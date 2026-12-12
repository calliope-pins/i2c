
namespace i2c // eeprom.ts
/*
https://github.com/calliope-net/eeprom
https://www.sparkfun.com/products/18355
[Datasheet] https://www.onsemi.com/pub/Collateral/CAT24C512-D.PDF
https://learn.sparkfun.com/tutorials/qwiic-eeprom-hookup-guide


https://github.com/sparkfun/Qwiic_EEPROM_Py/archive/main.zip 
Nach dem Beispiel - Code 'qwiic_eeprom.py'
https://github.com/sparkfun/Qwiic_EEPROM_Py/blob/main/qwiic_eeprom.py
*/ {
    // ========== I²C ==========
    export enum eI2Ceeprom {
        EEPROM_x50 = 0x50, EEPROM_x51 = 0x51, EEPROM_x52 = 0x52, EEPROM_x53 = 0x53,
        EEPROM_x54 = 0x54, EEPROM_x55 = 0x55, EEPROM_x56 = 0x56, EEPROM_x57 = 0x57
    }
    export enum eEEPROM_Startadresse { F800 = 0xF800, FC00 = 0xFC00, F000 = 0xF000, F400 = 0xF400 }

    const eeprom_pagesize = 128
    let q_i2c_eeprom_connected: boolean[] = [undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined]



    // ========== group="Qwiic EEPROM (I²C 0x50..0x57)" subcategory="EEPROM" color="#FF7F3F"

    //% group="Qwiic EEPROM (I²C 0x50..0x57)" subcategory="EEPROM" color="#FF7F3F"
    //% block="EEPROM angeschlossen || %i2c" weight=1
    export function eeprom_connected(i2c = eI2Ceeprom.EEPROM_x50): boolean {
        let index = i2c & 0x07
        if (q_i2c_eeprom_connected[index])
            return true
        else if (q_i2c_eeprom_connected[index] === undefined) { // nicht false und nicht true
            q_i2c_eeprom_connected[index] = pins.i2cWriteBuffer(i2c, Buffer.fromArray([0, 0])) == 0
            if (q_i2c_eeprom_connected[index])
                pins.i2cReadBuffer(i2c, 1) // 1 Byte von Adresse 0x0000 lesen, aber nicht auswerten
        }
        return q_i2c_eeprom_connected[index]
    }



    // ========== group="EEPROM lesen in Buffer" subcategory="EEPROM" color="#FF7F3F"

    //% group="EEPROM lesen in Buffer" subcategory="EEPROM" color="#FF7F3F"
    //% block="EEPROM lesen Adresse %startadresse Länge %size || %i2c" weight=6
    //% startadresse.shadow=hex16
    export function eeprom_read(startadresse: number, size: number, i2c = eI2Ceeprom.EEPROM_x50): Buffer {
        if (eeprom_connected(i2c) && size > 0 && between(startadresse, 0, 65536 - size)) {
            let bu = Buffer.create(2)
            bu.setNumber(NumberFormat.UInt16BE, 0, startadresse)
            pins.i2cWriteBuffer(i2c, bu, true) // sendet 2 Byte 16 Bit Adresse
            return pins.i2cReadBuffer(i2c, size) // empfängt die Daten
        }
        else
            return Buffer.create(size)
    }



    //% group="EEPROM vergleichen mit Byte" subcategory="EEPROM" color="#FF7F3F"
    //% block="ab Adresse %startadresse Länge %size zählen %byte || %i2c" weight=4
    //% startadresse.shadow=hex16
    //% byte.min=0 byte.max=255 byte.defl=255
    //% inlineInputMode=inline
    export function eeprom_count(startadresse: number, size: number, byte: number, i2c = eI2Ceeprom.EEPROM_x50) {
        let count = 0
        if (eeprom_connected(i2c) && size > 0 && between(startadresse, 0, 65536 - size)) {
            let bu = eeprom_read(startadresse, size, i2c)
            for (let off = 0; off < bu.length; off++) {
                if (bu.getUint8(off) == byte)
                    count++
            }
        }
        return count
    }

    //% group="EEPROM vergleichen mit Byte" subcategory="EEPROM" color="#FF7F3F"
    //% block="ab Adresse %startadresse Länge %size finden %byte || %i2c" weight=3
    //% startadresse.shadow=hex16
    //% byte.min=0 byte.max=255 byte.defl=255
    //% inlineInputMode=inline
    export function eeprom_find(startadresse: number, size: number, byte: number, i2c = eI2Ceeprom.EEPROM_x50) {
        if (eeprom_connected(i2c) && size > 0 && between(startadresse, 0, 65536 - size)) {
            let bu = eeprom_read(startadresse, size, i2c)
            for (let off = 0; off < bu.length; off++) {
                if (bu.getUint8(off) == byte)
                    return off
            }
        }
        return -1
    }






    // ========== group="EEPROM schreiben (16 Bit Adresse: 0..65535)" subcategory="EEPROM" color="#FF7F3F"

    //% group="EEPROM schreiben (16 Bit Adresse: 0..65535)" subcategory="EEPROM" color="#FF7F3F"
    //% block="EEPROM schreiben Adresse %startadresse Buffer %bytes || %i2c" weight=4
    //% startadresse.shadow=hex16
    export function eeprom_write(startadresse: number, buffer: Buffer, i2c = eI2Ceeprom.EEPROM_x50): boolean {
        let buffer_array = eeprom_split_buffer(startadresse, buffer)
        if (buffer_array && buffer_array.length > 0 && eeprom_connected(i2c)) {
            for (let bu of buffer_array) {
                pins.i2cWriteBuffer(i2c, bu)
                basic.pause(50) // All EEPROMs seem to have a max write time of 5ms
            }
            return true
        }
        else
            return false
    }



    //% group="EEPROM schreiben (16 Bit Adresse: 0..65535)" subcategory="EEPROM" color="#FF7F3F"
    //% block="Adresse %startadresse Buffer %buffer teilen in Pages[]" weight=3
    //% startadresse.shadow=hex16
    export function eeprom_split_buffer(startadresse: number, buffer: Buffer): Buffer[] {
        let buffer_array: Buffer[] = []
        if (buffer && buffer.length > 0 && between(startadresse, 0, 65536 - buffer.length)) {
            let size0 = eeprom_pagesize - (startadresse & 0x7F) // 128 - (die letzten 7 Bit der Adresse)
            let bu_adr = Buffer.create(2)
            bu_adr.setNumber(NumberFormat.UInt16BE, 0, startadresse)
            if (buffer.length <= size0)
                buffer_array.push(Buffer.concat([bu_adr, buffer])) // Array mit 1 Element
            else {
                buffer_array.push(Buffer.concat([bu_adr, buffer.slice(0, size0)])) // die ersten max. 128 Bytes bis EEPROM-Page-Ende
                startadresse = (startadresse & 0xFF80) + eeprom_pagesize
                for (let bu of buffer.slice(size0).chunked(eeprom_pagesize)) { // mehrere Buffer nicht länger als 128
                    bu_adr.setNumber(NumberFormat.UInt16BE, 0, startadresse)
                    buffer_array.push(Buffer.concat([bu_adr, bu]))
                    startadresse += eeprom_pagesize
                }
                /* let buffer1 = buffer.slice(0, size1) // die ersten max. 128 Bytes bis EEPROM-Page-Ende
                let buffer_array = buffer.slice(size1).chunked(eeprom_pagesize)
                buffer_array.insertAt(0, buffer1) 
                return buffer_array*/
            }
        }
        return buffer_array
    }


    /*
     // group="EEPROM schreiben (16 Bit Adresse: 0..65535)" subcategory="EEPROM" color="#FF7F3F"
     // block="Page %x16 %x2 löschen mit %byte || %i2c" weight=1
     // byte.min=0 byte.max=255 byte.defl=255
     // inlineInputMode=inline
     export function eeprom_write_page(x16: eHEX8bit, x2: eH2, byte: number, i2c = eI2Ceeprom.EEPROM_x50): boolean {
         if (eeprom_connected(i2c)) {
             let bu = Buffer.create(130)
             bu.setNumber(NumberFormat.UInt16BE, 0, (x16 << 8) + x2)
             bu.fill(byte, 2, 128)
             pins.i2cWriteBuffer(i2c, bu)
             basic.pause(50) // All EEPROMs seem to have a max write time of 5ms
             return true
         } else
             return false
     }
  */



    //% group="EEPROM 512 Page-Adressen je 128 Byte" subcategory="EEPROM" color="#FF7F3F"
    //% block="Page %x16 %x2"
    export function page(x16: eHEX8bit, x2: eH2) {
        return (x16 << 8) + x2
    }

    // HEX Parameter 128 Byte

    export enum eH2 {
        //% block="00"
        x00 = 0x00,
        //% block="80"
        x80 = 0x80
    }

    /* 
        // I2C EEPROM lesen -> in Buffer
        function i2cReadEEPROM(startadresse: number, size: number, i2c = eI2Ceeprom.EEPROM_x50): Buffer {
            if (eeprom_connected(i2c) && size > 0 && between(startadresse, 0, 65536 - size)) {
                let bu = Buffer.create(2)
                bu.setNumber(NumberFormat.UInt16BE, 0, startadresse)
                pins.i2cWriteBuffer(i2c, bu, true) // sendet 2 Byte 16 Bit Adresse
                return pins.i2cReadBuffer(i2c, size) // empfängt die Daten
            }
            else
                return Buffer.create(size)
        }
    
        // I2C  Buffer -> EEPROM programmieren
        function i2cWriteEEPROM(eeprom_location: number, buData: Buffer, i2c = eI2Ceeprom.EEPROM_x50) {
            if (between(eeprom_location, 0, 65536 - buData.length)) {
                let bu = Buffer.create(2 + buData.length) // 2 Byte 16 Bit Adresse, dann die Daten Byte (length)
                bu.setNumber(NumberFormat.UInt16BE, 0, eeprom_location)
                bu.write(2, buData)
                if (pins.i2cWriteBuffer(i2c, bu) != 0) { // schreibt diese Bytes ab Startadresse in EEPROM
                    basic.showNumber(i2c) // bei I²C Fehler die I²C Adresse anzeigen
                    control.waitMicros(100000) // 100ms
                    return false // und Abbruch
                } else {
                    control.waitMicros(10000) // 10ms
                    return true
                }
            } else return false
        }
    
    
        // ==========  group="EEPROM schreiben und lesen" color="#FF7F3F" subcategory="EEPROM"
    
        //% group="EEPROM lesen in Buffer (I²C 0x50..0x57)" color="#FF7F3F" subcategory="EEPROM"
        //% block="EEPROM lesen Adresse %adr Länge %size || %i2c" weight=6
        //% adr.shadow=hex16
        export function readEEPROM(adr: number, size: number, i2c = eI2Ceeprom.EEPROM_x50): Buffer {
            return i2cReadEEPROM(adr, size, i2c) //.toArray(NumberFormat.UInt8LE)
        }
    
        //% group="EEPROM schreiben (Adresse: 0..65535)" color="#FF7F3F" subcategory="EEPROM"
        //% block="EEPROM schreiben Adresse %adr Buffer %bytes || %i2c" weight=4
        //% adr.shadow=hex16
        export function progEEPROM(adr: number, bytes: Buffer, i2c = eI2Ceeprom.EEPROM_x50) {
            return i2cWriteEEPROM(adr, bytes, i2c)
        } */

} // eeprom.ts
