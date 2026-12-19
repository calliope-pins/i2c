
namespace i2c // qwiicopenlog.ts
/* 230808 231005
Calliope i2c Erweiterung für SparkFun Qwiic OpenLog
optimiert und getestet für die gleichzeitige Nutzung mehrerer i2c Module am Calliope mini
[Projekt-URL] https://github.com/calliope-net/log-qwiicopenlog
[README]      https://calliope-net.github.io/log-qwiicopenlog

i2c-Modul zum Lesen und Schreiben von Dateien auf Speicherkarte
[Hardware] https://www.sparkfun.com/products/15164
           https://learn.sparkfun.com/tutorials/qwiic-openlog-hookup-guide
[Firmware] https://github.com/sparkfun/Qwiic_OpenLog/archive/refs/heads/master.zip
[cpp-Code] https://github.com/sparkfun/SparkFun_Qwiic_OpenLog_Arduino_Library/archive/main.zip
[Forum]    https://forum.sparkfun.com/viewforum.php?f=105

[Register Map] https://cdn.sparkfun.com/assets/learn_tutorials/8/6/5/newthing.JPG

Register 0x01 Status
    Bit 0: SD/Init good
    Bit 1: Last Command Succeeded
    Bit 2: Last Command Known
    Bit 3: File Currently OpenLog
    Bit 4: In Root Directory

interne Variablen:
'iStatus' zeigt die letzte Aktion an: init, error_SD, start, dir, read, write, help
    kann zur Menüführung des Benutzers in den 'Knopf A/B' Ereignissen als boolean abgefragt werden oder zur Anzeige als Zahl
String-Array 'aSearchString' vordefinierte Filter für Verzeichnis Suche 'wildcards'
String-Array 'aFileName' die bei Verzeichnis Suche gefundenen Datei-Namen bzw. Verzeichnis-Namen
String-Array 'aFileContent' die gelesene Datei, je 32 Byte bzw. 32 Text-Zeichen in jedem Array-Element
'iSearchString', 'iFileName', 'iFileContent' ist der aktuelle Index in den Arrays
    damit kann über den Block getString ohne Index-Parameter immer der aktuelle Wert aus den Arrays abgerufen werden
    changeIndex verhindert, dass der Index außerhalb vom Array steht

Blöcke:
'init / set Status' testet, ob eine Speicherkarte bereit ist und stellt den Status auf 'error' oder 'start'
    wird auch aus höheren Menü-Ebenen aufgerufen, um den Status wieder auf 'start' zu stellen

'listDirectory' lädt Datei/Verzeichnis-Namen in das Array; weil der RAM begrenzt ist, wird eine max. Anzahl Dateinamen angegeben
    stellt danach den Index iFileName auf 0 und den Status auf 'dir'

'readFile' lädt die Datei in das Array; weil der RAM begrenzt ist, wird eine max. Anzahl Zeichen angegeben
    pro i2c command werden max. 32 Byte gelesen, die dem Array als ein 32-Zeichen-String-Element hinzu gefügt werden
    lesen endet bei 0xFF vorzeitig oder der angegebenen Anzahl Bytes
    beginnt immer am Anfang der Datei zu lesen; command 'Start Position' hat nicht funktioniert
    stellt danach den Index iFileContent auf 0 und den Status auf 'read'

'writeFile' schreibt in die Datei und teilt den String in Buffer-Größen von 31 Zeichen auf
    wird nur ausgeführt, wenn der Dateiname 8.3 gültig ist; das kann vorher getestet werden
    am Ende kann CR LF angehängt werden
    Datei wird angelegt; wenn sie existiert wird hinten angehängt
    stellt danach den Status auf 'write', die Arrays sind beim schreiben nicht betroffen

Blöcke bei ... mehr
    können über DropDown Listen jedes command von Qwiic OpenLog ausführen
    Dateigröße lesen (das Ergebnis kann bei read als Parameter übergeben werden)
    bei Löschen wird die Anzahl betroffener Dateien/Verzeichnisse zurück gegeben oder -1
    Verzeichnisse anlegen und wechseln (habe ich nicht getestet)
    Dateien anlegen und öffnen (ist nicht nötig, wird mit den Blöcken oben automatisch gemacht)
    Register lesen, status-Register siehe Link [Register Map] oben; Bit 0 wird bei init ausgewertet

'Qwiic OpenLog Test' schreibt verschieden lange Zeilen in Datei, um die Aufteilung in Buffer-Größen zu testen

Programmier-Beispiele, i2c-Module, Bilder, Bezugsquellen:
https://calliope-net.github.io/i2c-test/


Code anhand der original Datenblätter neu programmiert von Lutz Elßner im Juli 2023
 */ {
    const BUFFER_LENGTH: number = 32
    const q_i2c_openlog = 0x2A // { LOG_x2A = 0x2A, LOG_x29 = 0x29 }
    let q_i2c_openlog_connected: boolean = undefined

    export enum openlog_eReadRegister { // Qwiic OpenLog Register Nummern
        status = 1, id = 0, firmwareMajor = 2, firmwareMinor = 3, // interruptEnable = 4, initialize-writeonly = 5
        i2cAddress = 0x1E
    }



    // group="Qwiic OpenLog (I²C 0x2A)" subcategory=Speicherkarte color=#BF2F2F
    // block="I²C Modul angeschlossen" weight=7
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

    enum eWriteStringReadString { readFile = 9, list = 14, } // Qwiic OpenLog Register Nummern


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





    export enum openlog_eWriteStringReadInt32BE { // Qwiic OpenLog Register Nummern
        //% block="Größe (Bytes)"
        fileSize = 13,
        //% block="Datei(en) löschen"
        remove = 15,
        //% block="Remove Recursively"
        removeRecursively = 16
    }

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






    /* 
     
        // group="Datei lesen" subcategory=Speicherkarte color=#BF2F2F deprecated=1
        // block="READ List %filename max Länge %size" weight=4
        // filename.defl="CONFIG.TXT" size.defl=128
        export function openlog_read(filename: string, size: number): string[] {
            // ein i2cReadBuffer holt max. 32 Bytes
            // damit wird dem Array immer ein 32 Zeichen langer String hinzu gefügt
            // die gesamte Datei liegt dann in Teilen in den String-Array Elementen
            // Wiederholung solange gelesene Bytes <= pSize oder vorher bei EOF 0xFF
            //iFileContent = 0
            let content_list: string[] = [] // Array für die Text-Datei 32 Zeichen je Array-Element
            // let lReadBuffer: Buffer
            let string_utf8: string
            // let indexOf_0xFF: number
     
            if (size > 0) {
                //startPosition(pi2cADDR, 4)
     
                sendCommandString31(eWriteStringReadString.readFile, filename, false)
     
                // erste 32 Byte lesen oder weniger wenn pSize < 32
                let bu = pins.i2cReadBuffer(q_i2c_openlog, Math.min(BUFFER_LENGTH, size))
     
                // ein leerer Buffer beginnt mit 00, dann folgt 31 mal FF (ist bei DIR anders)
                // wenn das 1. Byte im Buffer 0x00 ist, ist die Datei zu Ende
                while (bu.length > 0 && bu[0] != 0x00) {// Buffer(0)=00 leere Datei Länge 0
     
                    string_utf8 = bu.toString() // gesamten Buffer in String konvertieren
                    let ixFF = string_utf8.indexOf(String.fromCharCode(0xFF)) // Buffer(Index)=FF end of file
                    if (ixFF > 0) {
                        content_list.push(string_utf8.substr(0, ixFF)) // vor dem 0xFF Zeichen ist der String zu Ende
                        break // EOF
                    } else
                        content_list.push(string_utf8)
     
                    if (size - content_list.length * BUFFER_LENGTH > 0)
                        // nächste 32 Byte lesen
                        bu = pins.i2cReadBuffer(q_i2c_openlog, Math.min(BUFFER_LENGTH, size - content_list.length * BUFFER_LENGTH))
                    else
                        break
                }
            }
            return content_list
        }
     */
    /* 
        // group="Datei lesen" subcategory=Speicherkarte color=#BF2F2F deprecated=1
        // block="READ Buffer %filename max Bytes %size" weight=4
        // filename.defl="ASCII.TXT" size.defl=32
        export function openlog_read_buffer(filename: string, size: number): Buffer {
            let buffer_list: Buffer[] = []
            sendCommandString31(eWriteStringReadString.readFile, filename, false)
            // gibt Buffer in voller 'size' zurück, nur 32 Byte gültig, danach FF
            let buffer = pins.i2cReadBuffer(q_i2c_openlog, Math.min(BUFFER_LENGTH, size))
     
            // ein leerer Buffer beginnt mit 00, dann folgt 31 mal FF (ist bei DIR anders)
            // wenn das 1. Byte im Buffer 0x00 ist, ist die Datei zu Ende
            while (buffer.length > 0 && buffer[0] != 0x00) {// Buffer(0)=00 leere Datei Länge 0
     
                // Buffer(Index)=FF end of file
                let buffer_length = buffer.length
                for (let offset = 0; offset < buffer.length; offset++) {
                    if (buffer[offset] == 0xFF) { // sucht im Buffer FF
                        buffer_length = offset
                        break // beendet for
                    }
                }
                // den ganzen Buffer (32) oder Teil bis zum FF in Liste sammeln
                buffer_list.push(buffer.slice(0, buffer_length))
     
                if (size - buffer_list.length * BUFFER_LENGTH > 0)
                    // nächste 32 Byte lesen, wenn size noch nicht erreicht
                    buffer = pins.i2cReadBuffer(q_i2c_openlog, Math.min(BUFFER_LENGTH, size - buffer_list.length * BUFFER_LENGTH))
                else
                    break // beendet while
            }
            return Buffer.concat(buffer_list) // alle Buffer in Liste zu einem Buffer zusammenfassen
        }
     */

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
    enum eWriteString { // Qwiic OpenLog Register Nummern
        createFile = 6, makeDirectory = 7, changeDirectory = 8, startPosition = 10, openFile = 11, writeFile = 12, syncFile = 17
    }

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

    /*  function write1Byte(pADDR: number, pRegister: number, repeat: boolean) {
         let b = Buffer.create(1)
         b.setUint8(0, pRegister)
         i2cWriteBuffer(pADDR, b, repeat)
     } */


} // qwiicopenlog.ts
