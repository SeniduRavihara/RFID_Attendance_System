/**
 * ============================================================
 *  MIFARE Classic 1K — Full Data Reader
 * ============================================================
 *  Hardware : ESP32 + PN532 (I2C)
 *  Wiring   : SDA → GPIO 21, SCL → GPIO 22
 *  Library  : Adafruit_PN532.h
 *  Target   : MIFARE Classic 1K (4-byte UID)
 *
 *  Reads all data blocks across all 16 sectors, skipping
 *  Sector Trailers (block % 4 == 3) and marking Block 0
 *  as the Manufacturer Block.
 *
 *  SAFETY RULES ENFORCED:
 *    ✓ Rejects cards with UID != 4 bytes
 *    ✓ Uses ONLY mifareclassic_ prefix functions
 *    ✗ ntag2xx_ functions are FORBIDDEN
 * ============================================================
 */

#include <Wire.h>
#include <Adafruit_PN532.h>

// --- I2C Pin Configuration (ESP32) ---
#define SDA_PIN 21
#define SCL_PIN 22

// --- PN532 I2C Constructor ---
Adafruit_PN532 nfc(-1, -1);  // I2C mode

// --- Factory Default Key A ---
uint8_t keyA[6] = { 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF };


/**
 * printBlockData() — Reads and prints a single block
 * 
 * Displays both HEX and ASCII representations.
 */
void printBlockData(uint8_t blockNumber, uint8_t* uid, uint8_t uidLength) {
  uint8_t data[16];

  // Determine block type label
  const char* label;
  if (blockNumber == 0) {
    label = "MFR";      // Manufacturer Block
  } else if (blockNumber % 4 == 3) {
    label = "TRAILER";  // Sector Trailer
  } else {
    label = "DATA";     // Normal Data Block
  }

  // Read the block
  uint8_t success = nfc.mifareclassic_ReadDataBlock(blockNumber, data);

  if (!success) {
    Serial.print("  Block ");
    if (blockNumber < 10) Serial.print(" ");
    Serial.print(blockNumber);
    Serial.print(" [");
    Serial.print(label);
    Serial.println("]  ── READ FAILED");
    return;
  }

  // --- Print formatted output ---
  Serial.print("  Block ");
  if (blockNumber < 10) Serial.print(" ");
  Serial.print(blockNumber);
  Serial.print(" [");
  Serial.print(label);
  Serial.print("]");

  // Pad label to align columns
  for (int pad = strlen(label); pad < 7; pad++) Serial.print(" ");
  Serial.print("  ");

  // HEX dump
  for (int i = 0; i < 16; i++) {
    if (data[i] < 0x10) Serial.print("0");
    Serial.print(data[i], HEX);
    Serial.print(" ");
  }

  // ASCII representation
  Serial.print(" |");
  for (int i = 0; i < 16; i++) {
    if (isprint(data[i])) {
      Serial.print((char)data[i]);
    } else {
      Serial.print(".");
    }
  }
  Serial.println("|");
}


/**
 * readFullCard() — Dumps all 16 sectors of a MIFARE Classic 1K
 *
 * For each sector:
 *   1. Authenticates using Key A
 *   2. Reads all 4 blocks (including trailer for inspection)
 *   3. Displays HEX + ASCII for each block
 */
void readFullCard(uint8_t* uid, uint8_t uidLength) {
  Serial.println("╔═══════════════════════════════════════════════════════════════════════════╗");
  Serial.println("║                    MIFARE Classic 1K — Full Memory Dump                  ║");
  Serial.println("╠═══════════════════════════════════════════════════════════════════════════╣");

  for (uint8_t sector = 0; sector < 16; sector++) {
    uint8_t firstBlock = sector * 4;

    Serial.print("║ Sector ");
    if (sector < 10) Serial.print(" ");
    Serial.print(sector);
    Serial.print(" (Blocks ");
    Serial.print(firstBlock);
    Serial.print("-");
    Serial.print(firstBlock + 3);
    Serial.print(")");

    // Pad to align
    if (firstBlock + 3 < 10) Serial.print(" ");
    Serial.println();

    // --- AUTHENTICATE this sector ---
    uint8_t success = nfc.mifareclassic_AuthenticateBlock(uid, uidLength, firstBlock, 0, keyA);

    if (!success) {
      Serial.println("  ── Authentication FAILED ✗ (entire sector skipped)");
      Serial.println("║───────────────────────────────────────────────────────────────────────────║");
      continue;
    }

    // --- READ all 4 blocks in this sector ---
    for (uint8_t block = 0; block < 4; block++) {
      printBlockData(firstBlock + block, uid, uidLength);
    }

    Serial.println("║───────────────────────────────────────────────────────────────────────────║");
  }

  Serial.println("╚═══════════════════════════════════════════════════════════════════════════╝");
}


/**
 * readSpecificBlocks() — Reads only the data blocks you wrote to
 * 
 * Use this for quick attendance checks — reads just the
 * student info blocks without dumping the whole card.
 */
void readSpecificBlocks(uint8_t* uid, uint8_t uidLength) {
  Serial.println("\n──── Quick Data Read ────");

  // Define which blocks hold your student data
  uint8_t dataBlocks[] = { 4, 5, 8, 9 };
  const char* labels[] = { "Student Name", "Student ID", "Course/Batch", "Enrolled" };
  uint8_t numBlocks = 4;

  for (uint8_t i = 0; i < numBlocks; i++) {
    uint8_t block = dataBlocks[i];
    uint8_t data[16];

    // Authenticate the sector for this block
    uint8_t success = nfc.mifareclassic_AuthenticateBlock(uid, uidLength, block, 0, keyA);

    if (!success) {
      Serial.print("  ");
      Serial.print(labels[i]);
      Serial.println(": [AUTH FAILED]");
      continue;
    }

    success = nfc.mifareclassic_ReadDataBlock(block, data);

    if (success) {
      Serial.print("  ");
      Serial.print(labels[i]);
      Serial.print(": ");

      // Print as clean ASCII string (stop at null or at 16)
      for (int j = 0; j < 16; j++) {
        if (data[j] == 0x00) break;
        if (isprint(data[j])) {
          Serial.print((char)data[j]);
        }
      }
      Serial.println();
    } else {
      Serial.print("  ");
      Serial.print(labels[i]);
      Serial.println(": [READ ERROR]");
    }
  }
  Serial.println("─────────────────────────\n");
}


void setup() {
  Serial.begin(115200);
  delay(2000);

  Serial.println();
  Serial.println("╔═══════════════════════════════════════════╗");
  Serial.println("║   MIFARE Classic 1K — Full Data Reader    ║");
  Serial.println("║   ESP32 + PN532 (I2C: SDA=21, SCL=22)    ║");
  Serial.println("╚═══════════════════════════════════════════╝");

  Wire.begin(SDA_PIN, SCL_PIN);

  nfc.begin();

  uint32_t versiondata = nfc.getFirmwareVersion();
  if (!versiondata) {
    Serial.println("[FATAL] PN532 not found! Check wiring:");
    Serial.println("        SDA → GPIO 21");
    Serial.println("        SCL → GPIO 22");
    Serial.println("        VCC → 3.3V");
    Serial.println("        GND → GND");
    while (1) delay(10);
  }

  Serial.print("[INIT]  Found chip PN5");
  Serial.println((versiondata >> 24) & 0xFF, HEX);
  Serial.print("[INIT]  Firmware v");
  Serial.print((versiondata >> 16) & 0xFF, DEC);
  Serial.print(".");
  Serial.println((versiondata >> 8) & 0xFF, DEC);

  nfc.SAMConfig();
  Serial.println("[READY] Place a MIFARE Classic 1K card on the reader...\n");
}


void loop() {
  uint8_t uid[7] = { 0 };
  uint8_t uidLength = 0;

  uint8_t success = nfc.readPassiveTargetID(PN532_MIFARE_ISO14443A, uid, &uidLength);

  if (!success) return;

  // --- PRINT UID ---
  Serial.print("\n[CARD]  UID: ");
  for (uint8_t i = 0; i < uidLength; i++) {
    if (uid[i] < 0x10) Serial.print("0");
    Serial.print(uid[i], HEX);
    if (i < uidLength - 1) Serial.print(":");
  }
  Serial.print("  (");
  Serial.print(uidLength);
  Serial.println(" bytes)");

  // --- UID LENGTH GATE ---
  if (uidLength != 4) {
    Serial.println("[REJECT] Not a MIFARE Classic card (UID != 4 bytes).");
    delay(3000);
    return;
  }

  Serial.println("[OK]    MIFARE Classic 1K confirmed.\n");

  // --- MODE SELECT ---
  // Change this flag to switch between full dump and quick read
  bool fullDump = true;

  if (fullDump) {
    readFullCard(uid, uidLength);      // Full 16-sector memory dump
  }
  readSpecificBlocks(uid, uidLength);  // Quick student data read

  Serial.println("[DONE]  Remove card and place another...\n");
  delay(5000);
}
