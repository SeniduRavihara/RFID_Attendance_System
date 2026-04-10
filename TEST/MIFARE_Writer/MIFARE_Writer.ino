/**
 * ============================================================
 *  MIFARE Classic 1K — Safe Data Writer
 * ============================================================
 *  Hardware : ESP32 + PN532 (I2C)
 *  Wiring   : SDA → GPIO 21, SCL → GPIO 22
 *  Library  : Adafruit_PN532.h
 *  Target   : MIFARE Classic 1K (4-byte UID)
 * 
 *  SAFETY RULES ENFORCED:
 *    ✓ Rejects cards with UID != 4 bytes
 *    ✓ NEVER writes to Sector Trailers (block % 4 == 3)
 *    ✓ NEVER writes to Block 0 (Manufacturer Block)
 *    ✓ All data padded to exactly 16 bytes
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
// When using I2C, pass the Wire interface directly.
// IRQ and RESET are not used in this wiring.
Adafruit_PN532 nfc(-1, -1);  // I2C mode (no IRQ, no RESET)

// --- Factory Default Key A ---
uint8_t keyA[6] = { 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF };

// ============================================================
//  MEMORY MAP REFERENCE — MIFARE Classic 1K
// ============================================================
//  Sector | Block 0 | Block 1 | Block 2 | Block 3 (TRAILER)
//  -------|---------|---------|---------|-------------------
//  S0     |  B0 ☠️   |  B1 ✅  |  B2 ✅  |  B3 🔒
//  S1     |  B4 ✅  |  B5 ✅  |  B6 ✅  |  B7 🔒
//  S2     |  B8 ✅  |  B9 ✅  |  B10 ✅ |  B11 🔒
//  S3     |  B12 ✅ |  B13 ✅ |  B14 ✅ |  B15 🔒
//  ...    |   ...   |   ...   |   ...   |  ...
//  S15    |  B60 ✅ |  B61 ✅ |  B62 ✅ |  B63 🔒
//
//  ☠️ = Manufacturer (READ-ONLY)  🔒 = Sector Trailer (DO NOT WRITE)
//  ✅ = Safe Data Block
// ============================================================


/**
 * isSafeBlock() — Logic Gate Protection
 * 
 * Returns true ONLY if the block is safe for writing:
 *   - Block 0 is the Manufacturer Block → FORBIDDEN
 *   - block % 4 == 3 is a Sector Trailer → FORBIDDEN
 *   - Everything else → SAFE
 */
bool isSafeBlock(uint8_t blockNumber) {
  if (blockNumber == 0) {
    Serial.println("[BLOCKED] Block 0 is the Manufacturer Block (READ-ONLY).");
    return false;
  }
  if (blockNumber % 4 == 3) {
    Serial.print("[BLOCKED] Block ");
    Serial.print(blockNumber);
    Serial.println(" is a Sector Trailer. Writing here would BRICK the sector.");
    return false;
  }
  return true;
}

/**
 * padTo16Bytes() — Ensures data is exactly 16 bytes
 * 
 * Copies the source string into a 16-byte buffer, padding
 * any remaining bytes with 0x00.
 */
void padTo16Bytes(const char* source, uint8_t* dest) {
  memset(dest, 0x00, 16);  // Zero-fill the entire buffer
  uint8_t len = strlen(source);
  if (len > 16) len = 16;  // Truncate if too long
  memcpy(dest, source, len);
}

/**
 * writeToBlock() — Authenticated Write with Full Safety
 * 
 * 1. Validates block safety (isSafeBlock)
 * 2. Authenticates the sector with Key A
 * 3. Pads data to 16 bytes
 * 4. Writes data to the block
 * 5. Reads back and verifies the write
 */
bool writeToBlock(uint8_t* uid, uint8_t uidLength, uint8_t blockNumber, const char* data) {
  Serial.println("--------------------------------------------");
  Serial.print("[WRITE] Target Block: ");
  Serial.print(blockNumber);
  Serial.print(" (Sector ");
  Serial.print(blockNumber / 4);
  Serial.println(")");

  // --- SAFETY GATE ---
  if (!isSafeBlock(blockNumber)) {
    Serial.println("[ABORT] Write operation cancelled for safety.");
    return false;
  }

  // --- AUTHENTICATE ---
  Serial.print("[AUTH]  Authenticating Block ");
  Serial.print(blockNumber);
  Serial.print("... ");

  uint8_t success = nfc.mifareclassic_AuthenticateBlock(uid, uidLength, blockNumber, 0, keyA);

  if (!success) {
    Serial.println("FAILED ✗");
    Serial.println("[ERROR] Authentication Failure. Check Key A or card compatibility.");
    return false;
  }
  Serial.println("SUCCESS ✓");

  // --- PAD DATA ---
  uint8_t paddedData[16];
  padTo16Bytes(data, paddedData);

  Serial.print("[DATA]  Writing: \"");
  Serial.print(data);
  Serial.print("\" (");
  Serial.print(strlen(data));
  Serial.println(" chars, padded to 16 bytes)");

  // --- WRITE ---
  success = nfc.mifareclassic_WriteDataBlock(blockNumber, paddedData);

  if (!success) {
    Serial.println("[ERROR] Write operation failed!");
    return false;
  }
  Serial.println("[OK]    Write complete.");

  // --- VERIFY (Read-back) ---
  uint8_t readBuffer[16];
  success = nfc.mifareclassic_ReadDataBlock(blockNumber, readBuffer);

  if (success && memcmp(paddedData, readBuffer, 16) == 0) {
    Serial.println("[VERIFY] ✓ Data verified successfully.");
  } else {
    Serial.println("[VERIFY] ✗ WARNING: Read-back mismatch!");
  }

  return true;
}


void setup() {
  Serial.begin(115200);
  delay(2000);  // Let ESP32 USB-CDC stabilize

  Serial.println();
  Serial.println("╔═══════════════════════════════════════════╗");
  Serial.println("║   MIFARE Classic 1K — Safe Data Writer    ║");
  Serial.println("║   ESP32 + PN532 (I2C: SDA=21, SCL=22)    ║");
  Serial.println("╚═══════════════════════════════════════════╝");

  // --- Initialize I2C on the correct ESP32 pins ---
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
  Serial.println("[READY] Place a MIFARE Classic 1K card on the reader...");
  Serial.println();
}


void loop() {
  uint8_t uid[7] = { 0 };
  uint8_t uidLength = 0;

  // --- SCAN FOR CARD ---
  uint8_t success = nfc.readPassiveTargetID(PN532_MIFARE_ISO14443A, uid, &uidLength);

  if (!success) return;  // No card detected, loop again

  // --- PRINT UID ---
  Serial.println("============================================");
  Serial.print("[CARD]  UID: ");
  for (uint8_t i = 0; i < uidLength; i++) {
    if (uid[i] < 0x10) Serial.print("0");
    Serial.print(uid[i], HEX);
    if (i < uidLength - 1) Serial.print(":");
  }
  Serial.print("  (");
  Serial.print(uidLength);
  Serial.println(" bytes)");

  // --- UID LENGTH GATE (MUST be 4 bytes for MIFARE Classic) ---
  if (uidLength != 4) {
    Serial.println("[REJECT] This is NOT a MIFARE Classic card.");
    Serial.println("         Expected 4-byte UID, got ");
    Serial.print(uidLength);
    Serial.println(" bytes.");
    Serial.println("         (Possibly NTAG/Ultralight — not supported)");
    delay(3000);
    return;
  }

  Serial.println("[OK]    MIFARE Classic 1K confirmed (4-byte UID).");

  // =========================================================
  //  WRITE YOUR DATA HERE
  //  Use safe blocks only: 1, 2, 4, 5, 6, 8, 9, 10, etc.
  //  NEVER use: 0, 3, 7, 11, 15, 19, 23, ... (trailers)
  // =========================================================

  // Example: Write a student name to Sector 1 (Blocks 4 & 5)
  writeToBlock(uid, uidLength, 4, "Senidu");        // Block 4 — Student Name (Part 1)
  writeToBlock(uid, uidLength, 5, "STU-2026-001");  // Block 5 — Student ID

  // Example: Write course info to Sector 2 (Blocks 8 & 9)
  writeToBlock(uid, uidLength, 8, "Batch09-WPDev");  // Block 8 — Course/Batch
  writeToBlock(uid, uidLength, 9, "2026-04-10");     // Block 9 — Enrollment Date

  // =========================================================
  //  SAFETY DEMO — These will be BLOCKED automatically
  // =========================================================
  Serial.println("\n--- Safety Gate Demo (these should be blocked) ---");
  writeToBlock(uid, uidLength, 0, "HACK");   // Block 0 — Manufacturer (BLOCKED)
  writeToBlock(uid, uidLength, 3, "HACK");   // Block 3 — Sector Trailer (BLOCKED)
  writeToBlock(uid, uidLength, 7, "HACK");   // Block 7 — Sector Trailer (BLOCKED)

  Serial.println("\n============================================");
  Serial.println("[DONE]  All operations complete.");
  Serial.println("[WAIT]  Remove card, then place another...\n");

  delay(5000);
}
