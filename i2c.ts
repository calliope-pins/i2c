
//% color=#007FFF icon="\uf1e6" block="I²C" weight=99
namespace i2c // i2c.ts // 24
/*


*/ {

    export enum ei2cAdressen {

        //% block="0x00"
        x00 = 0x00,

        //% block="0x00 Qwiic Ultrasonic Distance Sensor (HC-SR04)""
        UltrasonicDistance_x00 = 0x00,
        //% block="0x09 Qwiic Ultrasonic Distance Sensor (HC-SR04)""
        UltrasonicDistance_x09 = 0x09,

        //% block="0x03 Grove - 6-Position DIP Switch; 5-Way Switch"
        DIP_x03 = 0x03,

        //% block="0x10 Bosch BMX055 magnetic (Calliope v1-2)"
        magnetic_x10 = 0x10,

        //% block="0x11 Grove - 4-Channel SPDT Relay"
        Rel_x11 = 0x11,
        //% block="0x12 Grove - 4-Channel SPDT Relay"
        Rel_x12 = 0x12,

        //% block="0x18 Bosch BMX055 accelerometer (Calliope v1-2)"
        accelerometer_x18 = 0x18,

        //% block="0x18 Qwiic Single Relay (Default)"
        Relay_x18 = 0x18,
        //% block="0x19 Qwiic Single Relay (Jumper)"
        Relay_x19 = 0x19,
        //% block="0x1E Qwiic Single Relay"
        Relay_x1E = 0x1E,

        //% block="0x20 SparkFun Qwiic Joystick (Default)"
        Joystick_x20 = 0x20,
        //% block="0x21 SparkFun Qwiic Joystick"
        Joystick_x21 = 0x21,

        //% block="0x20 CalliBot (blockiert 8 Adressen 0x20-0x27)"
        CalliBot_x20 = 0x20,

        //% block="0x21 CalliBot"
        CalliBot_x21 = 0x21,

        //% block="0x22 CalliBot 2"
        CalliBot2_x22 = 0x22,

        //% block="0x24 PN532 NFC- und RFID-Modul"
        PN532_x24 = (0x48 >> 1),

        //% block="0x27 SparkFun Qwiic GPIO (Default)"
        GPIO_x27 = 0x27, 
        //% block="0x26 SparkFun Qwiic GPIO"
        GPIO_x26 = 0x26, 
        //GPIO_x25 = 0x25, GPIO_x24 = 0x24, GPIO_x23 = 0x23, GPIO_x22 = 0x22, GPIO_x21 = 0x21, GPIO_x20 = 0x20,


        //% block="0x28 SparkFun Capacitive Touch Slider - CAP1203"
        CAP1203_x28 = 0x28,

        // Power Delivery Board - USB-C (Qwiic)
        //Power = 0x28, Power_x29 = 0x29, Power_x2A = 0x2A, Power_x2B = 0x2B,

        //% block="0x29 SparkFun Laser Distance Sensor VL53L4CD und VL53L1X"
        LaserDistance_x29 = 0x29,

        //% block="0x2A SparkFun Qwiic OpenLog (Default)"
        LOG_x2A = 0x2A,
        //% block="0x29 SparkFun Qwiic OpenLog"
        LOG_x29 = 0x29,

        //% block="0x30 Grove - 16x2 LCD (nur v5 RGB Backlight)"
        RGB_16x2_V5 = 0x30, // RGB_16x2_x30 = 0x30, RGB_16x2_x62 = 0x62,

        //% block="0x36 Grove - Magnetic Rotary Position Sensor AS5600"
        AS5600 = 0x36,

        //% block="0x3C SparkFun Micro Temperature Sensor - STTS22H"
        STTS22H_x3C = 0x3C,

        //% block="0x3C Grove - OLED Display 0.96 (SSD1308)"
        OLED_1308_x3C = 0x3C,

        //% block="0x3C Grove - OLED Yellow&Blue Display 0.96 (SSD1315)"
        OLED_16x8_x3C = 0x3C,

        //% block="0x3C Grove - OLED Display 1.12 (SH1107) - Matrix"
        OLED_128x128_x3C = 0x3C,

        //% block="0x3D Grove - OLED Yellow&Blue Display 0.96 (SSD1315)"
        OLED_16x8_x3D = 0x3D,

        //% block="0x3D Grove - OLED Display 1.12 (SH1107) - Matrix"
        OLED_128x128_x3D = 0x3D,

        //% block="0x3E Grove - 16x2 LCD Display"
        LCD_16x2_x3E = 0x3E, //LCD_16x2_V4 = 0x70,

        //% block="0x40 Grove - 16-Channel PWM Driver (PCA9685)"
        PCA9685_x40 = 0x40,

        //% block="0x45 Gravity: I2C Digital Wattmeter (Default)"
        Wattmeter_x45 = 0x45,
        //% block="0x40 Gravity: I2C Digital Wattmeter"
        Wattmeter_x40 = 0x40,
        //% block="0x41 Gravity: I2C Digital Wattmeter"
        Wattmeter_x41 = 0x41,
        //% block="0x44 Gravity: I2C Digital Wattmeter"
        Wattmeter_x44 = 0x44,

        //% block="0x48 SparkFun Digital Temperature Sensor - TMP102"
        TMP102_x48 = 0x48,

        //% block="0x4B SparkFun Qwiic Keypad - 12 Button"
        Keypad_x4B = 0x4B,
        //% block="0x4A SparkFun Qwiic Keypad - 12 Button (Jumper)"
        Keypad_x4A_Jumper = 0x4A,

        //% block="0x4D UART Modul I2C-SPI SC16IS752"
        I2C_UART = 0x4D,

        //% block="0x50 SparkFun Qwiic EEPROM Breakout - 512Kbit (Default)"
        EEPROM_x50 = 0x50,
        //% block="0x51 SparkFun Qwiic EEPROM Breakout - 512Kbit"
        EEPROM_x51 = 0x51,
        //EEPROM_x52 = 0x52, EEPROM_x53 = 0x53, EEPROM_x54 = 0x54, EEPROM_x55 = 0x55, EEPROM_x56 = 0x56, EEPROM_x57 = 0x57,

        //% block="0x51 Grove - High Precision RTC (Real Time Clock)"
        RTC_x51 = 0x51,

        //% block="0x52 M5Stack U024-C Joystick"
        Joystick_x52 = 0x52,

        // 0x53 System Memory: 0x57 RF Switch Off: 0x51 RF Switch On: 0x55 Arduino Library Features
        // https://www.sparkfun.com/sparkfun-qwiic-dynamic-nfc-rfid-tag.html
        //% block="0x53 SparkFun Qwiic Dynamic NFC/RFID Tag"
        NFC_0x53 = 0x53, //NFC_0x57 = 0x57, NFC_0x51 = 0x51, NFC_0x55 = 0x55,

        //% block="0x5B Grove - 12 Key Capacitive I2C Touch Sensor V3 (MPR121)"
        MPR121_x5B = 0x5B, //MPR121_x5C = 0x5C, MPR121_x5D = 0x5D,

        //% block="0x5F M5Stack U305-B Card Keyboard"
        CardKB_x5F = 0x5F,

        //% block="0x5D SparkFun Qwiic Motor Driver (Default)"
        Motor_x5D = 0x5D, //Motor_x58 = 0x58, Motor_x59 = 0x59, Motor_x5A = 0x5A, Motor_x5B = 0x5B, Motor_x5C = 0x5C,
        //% block="0x5E SparkFun Qwiic Motor Driver"
        Motor_x5E = 0x5E, //Motor_x5F = 0x5F, Motor_x60 = 0x60, Motor_x61 = 0x61,

        //% block="0x60 SparkFun Proximity Sensor - 20cm, VCNL4040"
        VCNL4040_x60 = 0x60,

        //% block="0x62 Calliope mini CO2 Sensor - SCD40"
        SCD40_x62 = 0x62,

        //% block="0x64 Offline Language Learning Voice Recognition Sensor"
        Voive_x64 = 0x64,

        //% block="0x68 Bosch BMX055 gyro (Calliope v1-2)"
        gyro_x68 = 0x68,

        //% block="0x6F SparkFun Qwiic Button (Default)"
        QButton_x6F = 0x6F,
        //% block="0x6E SparkFun Qwiic Button"
        QButton_x6E = 0x6E,
        //% block="0x6D SparkFun Qwiic Button"
        QButton_x6D = 0x6D,
        //% block="0x6C SparkFun Qwiic Button"
        QButton_x6C = 0x6C,

        //% block="0x70 SparkFun Qwiic Multiplexer - 8 Channel (TCA9548A)"
        Multiplexer_x70 = 0x70,

        //% block="0x72 SparkFun 16x2 SerLCD - RGB Backlight (Qwiic)"
        LCD_16x2_x72 = 0x72,

        //% block="0x72 SparkFun 20x4 SerLCD - RGB Backlight (Qwiic)"
        LCD_20x4_x72 = 0x72,

        //% block="0x72 DFRobot Gravity Gesture & Face Detection Sensor"
        Gesture_x72 = 0x72,

        //% block="0x74 IS31FL3731 16x9 Charlieplexed PWM LED Driver"
        Charlieplexed_x74 = 0x74,

        //% block="0x7F"
        x7F = 0x7F
    }


    // ========== group="I²C" subcategory=I²C

    //% group="I²C Write / Read"
    //% block="i2cWriteBuffer I²C %i2cAdresse Buffer %buf || repeat %repeat" weight=9
    //% i2cAdresse.shadow=pins_i2cAdressen
    //% repeat.shadow=toggleYesNo
    export function i2cWriteBuffer(i2cAdresse: number, buf: Buffer, repeat = false) {
        return pins.i2cWriteBuffer(i2cAdresse, buf, repeat)
    }

    //% group="I²C Write / Read"
    //% block="i2cReadBuffer I²C %i2cAdresse size %size || repeat %repeat" weight=8
    //% i2cAdresse.shadow=pins_i2cAdressen
    //% size.min=1 size.max=128 size.defl=1
    //% repeat.shadow=toggleYesNo
    export function i2cReadBuffer(i2cAdresse: number, size: number, repeat = false) {
        return pins.i2cReadBuffer(i2cAdresse, size, repeat)
    }

    //% group="I²C Write / Read"
    //% block="i2cWriteReadBuffer I²C %i2cAdresse Buffer %buf size %size" weight=7
    //% i2cAdresse.shadow=pins_i2cAdressen
    export function i2cWriteReadBuffer(i2cAdresse: number, buf: Buffer, size: number) {
        let buffer: Buffer
        if (pins.i2cWriteBuffer(i2cAdresse, buf, true) == 0)
            buffer = pins.i2cReadBuffer(i2cAdresse, size)
        return buffer
    }



    //% blockId=pins_i2cAdressen
    //% group="I²C Adressen Liste"
    //% block="%i2cAdresse"
    //% blockSetVariable=i2cAdresse
    export function pins_i2cAdressen(i2cAdresse: ei2cAdressen): number {
        return i2cAdresse
    }


    //% group="sammelt gültige I²C-Adressen in Array"
    //% block="I²C-Scan von %von_i2cAdresse bis %bis_i2cAdresse Pause %ms ms"
    //% von_i2cAdresse.shadow=pins_i2cAdressen
    //% bis_i2cAdresse.shadow=pins_i2cAdressen bis_i2cAdresse.defl=pins.ei2cAdressen.x7F
    //% ms.min=0 ms.max=500 ms.defl=100
    export function i2cScan(von_i2cAdresse: number, bis_i2cAdresse: number, ms: number): number[] {
        let a: number[] = []
        if (between(von_i2cAdresse, 0, 127) && between(bis_i2cAdresse, 0, 127) && von_i2cAdresse <= bis_i2cAdresse) {
            let b = Buffer.create(1)
            b.setUint8(0, 0)
            let ex: number = 0
            for (let i = von_i2cAdresse; i <= bis_i2cAdresse; i++) {

                if (i == ei2cAdressen.LCD_16x2_x3E) { // reagiert nicht auf 1 Byte 0x00
                    pins.i2cWriteBuffer(ei2cAdressen.magnetic_x10, b) // vorher eine gültige Adresse aufrufen
                    ex = pins.i2cWriteBuffer(i, b)
                    //ex = pins.i2cWriteBuffer(i, Buffer.fromArray([0x80, 0x01]))
                }
                else
                    ex = pins.i2cWriteBuffer(i, b)

                if (ex == 0) {
                    a.push(i)
                    if (a.length >= 32)
                        break
                }
                basic.pause(ms)
            }
            pins.i2cWriteBuffer(ei2cAdressen.magnetic_x10, b) // am Ende eine gültige Adresse aufrufen
        }
        return a
    }


    //% group="sammelt gültige I²C-Adressen in HEX-String"
    //% block="I²C-Scan von %von_i2cAdresse bis %bis_i2cAdresse Pause %ms ms"
    //% von_i2cAdresse.shadow=pins_i2cAdressen
    //% bis_i2cAdresse.shadow=pins_i2cAdressen bis_i2cAdresse.defl=pins.ei2cAdressen.x7F
    //% ms.min=0 ms.max=500 ms.defl=100
    export function i2cScanToHex(von_i2cAdresse: number, bis_i2cAdresse: number, ms: number): string {
        return Buffer.fromArray(i2cScan(von_i2cAdresse, bis_i2cAdresse, ms)).toHex()
    }


    function between(i0: number, i1: number, i2: number): boolean { return (i0 >= i1 && i0 <= i2) }


} // i2c.ts
