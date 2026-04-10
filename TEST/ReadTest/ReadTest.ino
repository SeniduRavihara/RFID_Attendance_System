#include <Wire.h>
#include <Adafruit_PN532.h>

// Standard I2C pins for ESP32-C3 SuperMini
#define SDA_PIN 8
#define SCL_PIN 9

Adafruit_PN532 nfc(SDA_PIN, SCL_PIN);

void setup(void) {
  Serial.begin(115200);
  delay(3000); // Same delay that worked for your Hello World
  
  Serial.println("\n--- PN532 NFC TEST ---");

  // Start I2C on the correct C3 pins
  Wire.begin(SDA_PIN, SCL_PIN);

  nfc.begin();

  uint32_t versiondata = nfc.getFirmwareVersion();
  if (!versiondata) {
    Serial.println("Wait... Didn't find PN53x board.");
    Serial.println("Check SDA -> Pin 8 and SCL -> Pin 9");
    while (1) delay(10);
  }
  
  Serial.println("PN532 Found! System Ready.");
  nfc.SAMConfig();
}

void loop(void) {
  uint8_t success;
  uint8_t uid[] = { 0, 0, 0, 0, 0, 0, 0 }; 
  uint8_t uidLength;

  success = nfc.readPassiveTargetID(PN532_MIFARE_ISO14443A, uid, &uidLength, 500);
  
  if (success) {
    Serial.print("Card Found! UID: ");
    for (uint8_t i = 0; i < uidLength; i++) {
      Serial.print(uid[i], HEX); Serial.print(" ");
    }
    Serial.println("");
    delay(1000);
  } else {
    // This keeps the terminal moving so you know it's still alive
    static unsigned long lastBeat = 0;
    if (millis() - lastBeat > 2000) {
      Serial.println("Waiting for card tap...");
      lastBeat = millis();
    }
  }
}