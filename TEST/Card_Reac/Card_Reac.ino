#include <Wire.h>
#include <Adafruit_PN532.h>

#define PN532_IRQ   (2)
#define PN532_RESET (3) 

Adafruit_PN532 nfc(PN532_IRQ, PN532_RESET);

void setup(void) {
  Serial.begin(115200);
  while (!Serial) delay(10); 
  
  Serial.println("--- MIFARE Classic Data Reader ---");

  nfc.begin();
  uint32_t versiondata = nfc.getFirmwareVersion();
  if (!versiondata) {
    Serial.print("PN532 not found!");
    while (1); 
  }

  nfc.SAMConfig();
  Serial.println("Place your card on the reader...");
}

void loop(void) {
  uint8_t success;
  uint8_t uid[] = { 0, 0, 0, 0, 0, 0, 0 }; 
  uint8_t uidLength;                       

  // 1. Wait for a card
  success = nfc.readPassiveTargetID(PN532_MIFARE_ISO14443A, uid, &uidLength);

  if (success) {
    Serial.println("------------------------------------");
    Serial.print("Card Found! UID: "); nfc.PrintHex(uid, uidLength);

    // 2. Authenticate Sector 1 (Block 4) using the Default Key A
    uint8_t keya[] = { 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF };
    success = nfc.mifareclassic_AuthenticateBlock(uid, uidLength, 4, 0, keya);

    if (success) {
      Serial.println("Authentication: SUCCESS");

      // 3. Read the 16-byte data block
      uint8_t data[16];
      success = nfc.mifareclassic_ReadDataBlock(4, data);

      if (success) {
        Serial.println("Data found in Block 4:");
        
        // Print as HEX
        Serial.print("Hex:   ");
        nfc.PrintHex(data, 16);
        
        // Print as Text (ASCII)
        Serial.print("Text:  ");
        for (int i = 0; i < 16; i++) {
          if (isprint(data[i])) {
            Serial.print((char)data[i]);
          } else {
            Serial.print('.'); // Print a dot for non-readable characters
          }
        }
        Serial.println();
      } else {
        Serial.println("Error: Could not read block 4.");
      }
    } else {
      Serial.println("Authentication: FAILED (Check Key A)");
    }
    
    // Delay before next scan to avoid flooding the Serial Monitor
    delay(3000);
    Serial.println("\nReady for next scan...");
  }
}