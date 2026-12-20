
namespace i2c // qwiicopenlog.ts
/* 230808 231005
Calliope i2c Erweiterung für SparkFun Qwiic OpenLog
optimiert und getestet für die gleichzeitige Nutzung mehrerer i2c Module am Calliope mini
[Projekt-URL] https://github.com/calliope-pins/i2c
[README]      https://calliope-net.github.io/openlog/

i2c-Modul zum Lesen und Schreiben von Dateien auf Speicherkarte
[Hardware] https://www.sparkfun.com/products/15164
           https://learn.sparkfun.com/tutorials/qwiic-openlog-hookup-guide
[Firmware] https://github.com/sparkfun/Qwiic_OpenLog/
[cpp-Code] https://github.com/sparkfun/SparkFun_Qwiic_OpenLog_Arduino_Library/
[Forum]    https://community.sparkfun.com/

[Register Map] https://cdn.sparkfun.com/assets/learn_tutorials/8/6/5/newthing.JPG

Register 0x01 Status
    Bit 0: SD/Init good
    Bit 1: Last Command Succeeded
    Bit 2: Last Command Known
    Bit 3: File Currently OpenLog
    Bit 4: In Root Directory


Programmier-Beispiele, i2c-Module, Bilder, Bezugsquellen:
https://calliope-net.github.io/i2c-test/

Code anhand der original Datenblätter neu programmiert von Lutz Elßner im Juli 2023
grundlegend überarbeitet, Verwendung von Buffer, jetzt Binärdateien möglich (nicht nur Text) im Dezember 2026
 */ {
    const BUFFER_LENGTH: number = 32
    const q_i2c_openlog = 0x2A // { LOG_x2A = 0x2A, LOG_x29 = 0x29 }
    let q_i2c_openlog_connected: boolean = undefined


    // ========== Qwiic OpenLog Register Nummern (0..17 und 30) in Enums

    export enum openlog_eReadRegister { // Qwiic OpenLog Register Nummern (1 Byte R/W)
        status = 1,         // R/W Status bits of the Device. Bit 0: SD/Init Good; Bit 1: Last Command Succeeded; Bit 2: Last Command Known; Bit 3: File Currently Open; Bit 4: In Root Directory
        id = 0,             // R   Unique Identifier
        firmwareMajor = 2,  // R   Firmware Version (zusammen mit Byte 3)
        firmwareMinor = 3,  // R   Firmware Version
        //interruptEnable = 4,// R/W There are no interrupts on the Qwiic OpenLog
        //initialize = 5,     // W   Write to this register to initialize the Log.
        i2cAddress = 0x1E   // R/W Value between 0x08 and 0x77 (inclusive) that is the address of this device. Overridden if ADR jumper is closed (address becomes 0x29). Default address is 0x2A.
    }

    enum eWriteStringReadString { // Qwiic OpenLog Register Nummern (Write Filename -> in Schleife je 32 Byte in Buffer lesen)
        readFile = 9,   // R/W Write a string of characters to this register to load the contents of this file into the response buffer, the device will respond with the file contents.
        list = 14       // R   Writing a string of characters to this register will list the contents of this folder shared with the string into the response buffer, simply writing nothing or "\0" to the register will list all file contents.
    }

    export enum openlog_eWriteStringReadInt32BE { // Qwiic OpenLog Register Nummern (Write Filename -> 2 Byte Int32BE lesen)
        //% block="Größe (Bytes)"
        fileSize = 13,          // R/W Write a string of characters to this register to load the contents of this file into the response buffer, the device will respond with the file contents.
        //% block="Datei(en) löschen"
        remove = 15,            // R/W Write a string of characters to this register to delete the file of the same name. Will respond with the number of files removed.
        //% block="Remove Recursively"
        removeRecursively = 16  // R/W Write a string of characters to this register to recursively remove the file. Will respond with the number of files removed
    }
    enum eWriteString { // Qwiic OpenLog Register Nummern (Write DIR/Filename -> keine Antwort)
        //createFile = 6,     // W Write a characters into this register to create a file. This does not open the file.
        //makeDirectory = 7,  // W Write a string of characters into this register to create a directory
        //changeDirectory = 8,// W Write a string of characters into this register to change directories. Writing ".." changes to root
        //startPosition = 10, // W Write a string of characters to this register to change the start position of each new read.
        openFile = 11,      // W Write a string of characters to this register to create a new file and open it for writing. Will open the file if it already exists.
        writeFile = 12,     // W Send a character to this register to write it to the current file
        syncFile = 17       // W Write to this register to send characters to the current file. Only works in firmware version 3.0
    }



    // ========== group="Qwiic OpenLog (I²C 0x2A)" subcategory=Speicherkarte color=#BF2F2F

    // private, wird intern aufgerufen
    function openlog_connected() { // beim Aufruf nicht die Klammer vergessen!
        if (q_i2c_openlog_connected)
            return true
        else if (q_i2c_openlog_connected === undefined) { // nicht false
            q_i2c_openlog_connected = pins.i2cWriteBuffer(q_i2c_openlog, Buffer.fromArray([openlog_eReadRegister.status])) == 0
            if (q_i2c_openlog_connected)
                i2cReadBuffer(q_i2c_openlog, 1) // liest Status, aber wertet nicht aus
        }
        return q_i2c_openlog_connected
    }

    export enum openlog_eStatus {
        //% block="I²C Modul angeschlossen"
        connected,
        //% block="Speicherkarte bereit"
        ready
    }

    //% group="Qwiic OpenLog (I²C 0x2A)" subcategory=Speicherkarte color=#BF2F2F
    //% block="%e" weight=6
    export function openlog_status(e: openlog_eStatus): boolean {
        if (e == openlog_eStatus.connected)
            return openlog_connected()
        else if (openlog_connected()) {
            // Register 5 Initialize (writeonly) bei initialize stürzt Calliope ab
            // pins.i2cWriteBuffer(q_i2c_openlog, Buffer.fromArray([5])) // initialize-writeonly = 5
            // Register 1 Status (write-read)
            let status = openlog_read_register(openlog_eReadRegister.status)
            return status > 0 && (status & 0x01) == 1 // Bit 0: SD / Init good
        } else
            return false
    }


    //% group="Qwiic OpenLog (I²C 0x2A)" subcategory=Speicherkarte color=#BF2F2F
    //% block="Register lesen %register" weight=4
    export function openlog_read_register(register: openlog_eReadRegister): number {
        if (openlog_connected()) { // nicht die Klammer vergessen!
            let bu = i2cWriteReadBuffer(q_i2c_openlog, Buffer.fromArray([register]), 1)
            if (bu)
                return bu[0]
            else
                return 0
        } else
            return -1 // Modul Speicherkarte nicht gefunden
    }



    // ========== group="i2c Verzeichnis/Datei lesen in internes Array 'FileName'"



    // ========== group="Verzeichnis lesen" subcategory=Speicherkarte color=#BF2F2F

    //% group="Dateinamen lesen" subcategory=Speicherkarte color=#BF2F2F
    //% block="DIR[] %filename max Dateinamen %count" weight=4
    //% filename.defl="*.*"
    //% count.min=1 count.max=16 count.defl=8
    export function openlog_dir(filename: string, count: number): string[] {
        let filenamen_list: string[] = [] // Array für die Dateinamen
        if (openlog_connected()) { // nicht die Klammer vergessen!
            let string_utf8: string
            // let indexOf_0x00: number

            sendCommandString31(eWriteStringReadString.list, filename, false)

            // ersten Dateiname lesen
            let bu = pins.i2cReadBuffer(q_i2c_openlog, BUFFER_LENGTH)
            while (filenamen_list.length < count && // max. Anzahl zu lesende Dateinamen erreicht
                bu.length > 0 && bu[0] != 0xFF) { // Buffer(0)=FF end of directory listing

                string_utf8 = bu.toString() // gesamten Buffer in UTF8 String konvertieren
                let ix00 = string_utf8.indexOf(String.fromCharCode(0)) // Buffer(Index)=0 end of filename
                if (ix00 > 0) {
                    filenamen_list.push(string_utf8.substr(0, ix00)) // vor dem 0x00 Zeichen ist der String zu Ende
                } else {
                    filenamen_list.push(string_utf8)
                }

                // nächsten Dateiname lesen
                bu = pins.i2cReadBuffer(q_i2c_openlog, BUFFER_LENGTH)
            }
        }
        return filenamen_list
    }




    // ========== group="Datei lesen" subcategory=Speicherkarte color=#BF2F2F





    //% group="Datei lesen / löschen" subcategory=Speicherkarte color=#BF2F2F
    //% block="%e %filename" weight=8
    //% filename.defl="ASCII.TXT"
    export function openlog_size(e: openlog_eWriteStringReadInt32BE, filename: string): number {
        if (openlog_connected()) { // nicht die Klammer vergessen!
            sendCommandString31(e, filename, true)
            return pins.i2cReadBuffer(q_i2c_openlog, 4).getNumber(NumberFormat.Int32BE, 0)
        }
        else
            return -1 // Modul Speicherkarte nicht gefunden
    }



    //% group="Datei lesen / löschen" subcategory=Speicherkarte color=#BF2F2F
    //% block="READ Buffer %filename || max Bytes %size" weight=7
    //% filename.defl="ASCII.TXT"
    export function openlog_read_bin(filename: string, size?: number): Buffer {
        if (openlog_connected()) {
            // Größe der Datei ermitteln, dann alle Zeichen (0..255) ohne Rücksicht auf EOF und 00 binär einlesen
            if (size === undefined)
                size = openlog_size(openlog_eWriteStringReadInt32BE.fileSize, filename)
            else
                size = Math.min(openlog_size(openlog_eWriteStringReadInt32BE.fileSize, filename), size)

            let buffer_list: Buffer[] = []

            sendCommandString31(eWriteStringReadString.readFile, filename, false) // startet das Datei lesen

            while (size - buffer_list.length * BUFFER_LENGTH > 0) {
                // Buffer je 32 Bytes in Array sammeln; letzter Buffer kann kleiner sein
                buffer_list.push(pins.i2cReadBuffer(q_i2c_openlog, Math.min(BUFFER_LENGTH, size - buffer_list.length * BUFFER_LENGTH)))
            }

            return Buffer.concat(buffer_list) // alle Buffer in Liste zu einem Buffer zusammenfassen
        }
        else
            return null // Modul Speicherkarte nicht gefunden
    }





    //% group="Datei lesen / löschen" subcategory=Speicherkarte color=#BF2F2F
    //% block="READ Text[] %filename || %delimiter max Länge %size" weight=3
    //% filename.defl="ASCII.TXT"
    //% delimiter.shadow=i2c_eDelimiter
    export function openlog_read_string(filename: string, delimiter?: string, size?: number): string[] {
        let buffer = openlog_read_bin(filename, size)
        if (buffer) {
            let text = buffer.toString()
            if (delimiter === undefined)
                return [text] // ein Element im Array
            else
                return text.split(delimiter)
        } else
            return [] // Modul Speicherkarte nicht gefunden
    }


    // ========== 

    //% group="Datei schreiben / anhängen" subcategory=Speicherkarte color=#BF2F2F
    //% block="APPEND %filename Buffer %buffer" weight=4
    //% filename.defl="TEXT.TXT"
    export function openlog_write_bin(filename: string, buffer: Buffer) {
        if (openlog_connected()) {
            // Append (open or create and open)
            sendCommandString31(eWriteString.openFile, filename, false)

            // buffer teilen in max. 31 Bytes
            let buffer_list: Buffer[] = buffer.chunked(31)

            for (let bu of buffer_list) {
                // Register 12 writeFile + 31 Bytes in Datei schreiben
                pins.i2cWriteBuffer(q_i2c_openlog, Buffer.concat([Buffer.fromArray([eWriteString.writeFile]), bu]))
                control.waitMicros(50)
            }
        }
    }


    //% group="Datei schreiben / anhängen" subcategory=Speicherkarte color=#BF2F2F
    //% block="APPEND %filename Text %text || %delimiter" weight=3
    //% filename.defl="TEXT.TXT"
    //% text.shadow=i2c_text
    //% delimiter.shadow=i2c_eDelimiter
    export function openlog_write_string(filename: string, text: any, delimiter?: string) {
        if (openlog_connected()) {
            let text1 = ""
            if (delimiter === undefined)
                text1 = convertToText(text)
            else
                text1 = convertToText(text) + delimiter
            openlog_write_bin(filename, Buffer.fromUTF8(text1))
        }
    }



    //% group="Datei schreiben / anhängen" subcategory=Speicherkarte color=#BF2F2F
    //% block="WRITE %filename Zeilen 0-94 Zeichen" weight=2
    //% filename.defl="ASCII95.TXT"
    export function openlog_write_test(filename: string) {
        if (openlog_connected()) {
            openlog_size(openlog_eWriteStringReadInt32BE.remove, filename)
            let s = ""
            for (let zeichencode = 33; zeichencode < 127; zeichencode++) {
                openlog_write_string(filename, s, i2c_eDelimiter(eDelimiter.CRLF))
                s = s + String.fromCharCode(zeichencode)
            }
        }
    }

    //% group="Datei schreiben / anhängen" subcategory=Speicherkarte color=#BF2F2F
    //% block="Speicherkarte entfernen" weight=1
    export function openlog_sync_file() {
        // if you definitely want your buffer synced right now then you can manually call it
        // only works in firmware version 3.0
        if (openlog_connected()) {
            pins.i2cWriteBuffer(q_i2c_openlog, Buffer.fromArray([eWriteString.syncFile]))
        }
    }


    // ========== 


    export enum eDelimiter {
        //% block=" "
        none = 0,
        CRLF = 1310,
        CR = 13,
        LF = 10,
        Komma = 44,
        Semikolon = 59,
        Tab = 9,
        Space = 32
    }

    //% blockId=i2c_eDelimiter blockHidden=1
    //% group="Datei lesen" subcategory=Speicherkarte color=#BF2F2F
    //% block="%e"
    export function i2c_eDelimiter(e: eDelimiter): string {
        if (e == eDelimiter.none)
            return undefined
        else if (e == eDelimiter.CRLF)
            return String.fromCharCode(13) + String.fromCharCode(10)
        else
            return String.fromCharCode(e)
    }



    // ========== private

    function sendCommandString31(command: number, text: string, repeat: boolean) {
        if (text.length > 31)
            text = text.substr(0, 31)
        /*         let buffer = Buffer.create(text.length + 1)
                buffer[0] = command
                for (let i = 0; i < text.length; i++) {
                    buffer[i + 1] = text.charCodeAt(i)
                } */
        let buffer = Buffer.concat([Buffer.fromArray([command]), Buffer.fromUTF8(text)])
        pins.i2cWriteBuffer(q_i2c_openlog, buffer, repeat)
        control.waitMicros(50)
    }



} // qwiicopenlog.ts
