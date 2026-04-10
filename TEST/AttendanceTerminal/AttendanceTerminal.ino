/**
 * ============================================================
 *  MIFARE Classic 1K — Attendance Terminal
 * ============================================================
 *  Hardware : ESP32 + PN532 (I2C)
 *  Wiring   : SDA → GPIO 21, SCL → GPIO 22
 *  Library  : Adafruit_PN532.h
 *  Target   : MIFARE Classic 1K (4-byte UID)
 *
 *  OPERATION MODES (via Serial Menu):
 *    [1] ENROLL  — Write student data to a blank card
 *    [2] ATTEND  — Read card and log attendance
 *    [3] DUMP    — Full memory dump for debugging
 *    [4] ERASE   — Clear student data blocks (zero-fill)
 *
 *  DATA LAYOUT:
 *    Block  4 → Student Name     (Sector 1)
 *    Block  5 → Student ID       (Sector 1)
 *    Block  8 → Course / Batch   (Sector 2)
 *    Block  9 → Enrollment Date  (Sector 2)
 *    Block 12 → Last Attendance  (Sector 3) — auto-updated
 *    Block 13 → Attend Count     (Sector 3) — auto-incremented
 *
 *  SAFETY RULES ENFORCED:
 *    ✓ uidLength == 4 verified before any operation
 *    ✓ isSafeBlock() gate on ALL write operations
 *    ✓ Block 0 (Manufacturer) — NEVER written
 *    ✓ Sector Trailers (block % 4 == 3) — NEVER written
 *    ✓ All data padded to exactly 16 bytes
 *    ✓ Uses ONLY mifareclassic_ prefix functions
 *    ✗ ntag2xx_ functions are STRICTLY FORBIDDEN
 * ============================================================
 */

#include <Wire.h>
#include <Adafruit_PN532.h>

// --- I2C Pin Configuration (ESP32) ---
#define SDA_PIN 21
#define SCL_PIN 22

// --- PN532 I2C Constructor ---
Adafruit_PN532 nfc(-1, -1);

// --- Factory Default Key A ---
uint8_t keyA[6] = { 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF };

// --- Data Block Assignments ---
#define BLOCK_STUDENT_NAME    4   // Sector 1, Block 0
#define BLOCK_STUDENT_ID      5   // Sector 1, Block 1
#define BLOCK_COURSE_BATCH    8   // Sector 2, Block 0
#define BLOCK_ENROLL_DATE     9   // Sector 2, Block 1
#define BLOCK_LAST_ATTEND    12   // Sector 3, Block 0
#define BLOCK_ATTEND_COUNT   13   // Sector 3, Block 1

// --- Current Operation Mode ---
enum Mode { MODE_MENU, MODE_ENROLL, MODE_ATTEND, MODE_DUMP, MODE_ERASE };
Mode currentMode = MODE_MENU;


// ============================================================
//  CORE SAFETY FUNCTIONS
// ============================================================

/**
 * isSafeBlock() — Logic Gate Protection
 * Returns true ONLY for writable data blocks.
 */
bool isSafeBlock(uint8_t blockNumber) {
  if (blockNumber == 0) {
    Serial.println("  [BLOCKED] Block 0 — Manufacturer Block (READ-ONLY)");
    return false;
  }
  if (blockNumber % 4 == 3) {
    Serial.print("  [BLOCKED] Block ");
    Serial.print(blockNumber);
    Serial.println(" — Sector Trailer (BRICK RISK)");
    return false;
  }
  return true;
}

/**
 * padTo16Bytes() — Pads a string to exactly 16 bytes
 */
void padTo16Bytes(const char* source, uint8_t* dest) {
  memset(dest, 0x00, 16);
  uint8_t len = strlen(source);
  if (len > 16) len = 16;
  memcpy(dest, source, len);
}

/**
 * authenticateBlock() — Authenticate with serial feedback
 */
bool authenticateBlock(uint8_t* uid, uint8_t uidLength, uint8_t blockNumber) {
  uint8_t success = nfc.mifareclassic_AuthenticateBlock(uid, uidLength, blockNumber, 0, keyA);
  if (!success) {
    Serial.print("  [AUTH] Block ");
    Serial.print(blockNumber);
    Serial.println(" — Authentication FAILED ✗");
    return false;
  }
  Serial.print("  [AUTH] Block ");
  Serial.print(blockNumber);
  Serial.println(" — Authentication SUCCESS ✓");
  return true;
}

/**
 * safeWrite() — Write with full safety chain
 */
bool safeWrite(uint8_t* uid, uint8_t uidLength, uint8_t blockNumber, const char* data) {
  if (!isSafeBlock(blockNumber)) return false;
  if (!authenticateBlock(uid, uidLength, blockNumber)) return false;

  uint8_t paddedData[16];
  padTo16Bytes(data, paddedData);

  uint8_t success = nfc.mifareclassic_WriteDataBlock(blockNumber, paddedData);
  if (!success) {
    Serial.print("  [WRITE] Block ");
    Serial.print(blockNumber);
    Serial.println(" — WRITE FAILED ✗");
    return false;
  }

  // Verify
  uint8_t readBack[16];
  success = nfc.mifareclassic_ReadDataBlock(blockNumber, readBack);
  if (success && memcmp(paddedData, readBack, 16) == 0) {
    Serial.print("  [WRITE] Block ");
    Serial.print(blockNumber);
    Serial.println(" — VERIFIED ✓");
    return true;
  } else {
    Serial.print("  [WRITE] Block ");
    Serial.print(blockNumber);
    Serial.println(" — VERIFY FAILED ✗ (data mismatch)");
    return false;
  }
}

/**
 * safeRead() — Read a block into a buffer
 */
bool safeRead(uint8_t* uid, uint8_t uidLength, uint8_t blockNumber, uint8_t* buffer) {
  if (!authenticateBlock(uid, uidLength, blockNumber)) return false;

  uint8_t success = nfc.mifareclassic_ReadDataBlock(blockNumber, buffer);
  if (!success) {
    Serial.print("  [READ] Block ");
    Serial.print(blockNumber);
    Serial.println(" — READ FAILED ✗");
    return false;
  }
  return true;
}

/**
 * blockToString() — Extract a null-terminated ASCII string from block data
 */
void blockToString(uint8_t* data, char* output, uint8_t maxLen) {
  uint8_t i;
  for (i = 0; i < 16 && i < maxLen - 1; i++) {
    if (data[i] == 0x00) break;
    if (isprint(data[i])) {
      output[i] = (char)data[i];
    } else {
      output[i] = '.';
    }
  }
  output[i] = '\0';
}

/**
 * readSerialLine() — Blocking read of a line from Serial
 */
void readSerialLine(char* buffer, uint8_t maxLen) {
  uint8_t idx = 0;
  while (true) {
    if (Serial.available()) {
      char c = Serial.read();
      if (c == '\n' || c == '\r') {
        if (idx > 0) break;  // Ignore leading newlines
        continue;
      }
      if (idx < maxLen - 1) {
        buffer[idx++] = c;
      }
    }
  }
  buffer[idx] = '\0';
}


// ============================================================
//  WAIT FOR CARD — Shared by all modes
// ============================================================

bool waitForCard(uint8_t* uid, uint8_t* uidLength) {
  Serial.println("\n[SCAN] Place a MIFARE Classic 1K card on the reader...");

  while (true) {
    uint8_t success = nfc.readPassiveTargetID(PN532_MIFARE_ISO14443A, uid, uidLength);
    if (success) {
      // Print UID
      Serial.print("[CARD] UID: ");
      for (uint8_t i = 0; i < *uidLength; i++) {
        if (uid[i] < 0x10) Serial.print("0");
        Serial.print(uid[i], HEX);
        if (i < *uidLength - 1) Serial.print(":");
      }
      Serial.println();

      // UID Length Gate
      if (*uidLength != 4) {
        Serial.println("[REJECT] Not a MIFARE Classic card (UID != 4 bytes).");
        Serial.println("         Possibly NTAG/Ultralight. Please use a Classic card.");
        delay(3000);
        return false;
      }

      Serial.println("[OK]   MIFARE Classic 1K confirmed (4-byte UID).");
      return true;
    }
  }
}


// ============================================================
//  MODE 1: ENROLL — Write student data to card
// ============================================================

void doEnroll() {
  Serial.println("\n╔═════════════════════════════════════╗");
  Serial.println("║      MODE: ENROLL NEW STUDENT       ║");
  Serial.println("╚═════════════════════════════════════╝");

  uint8_t uid[7] = { 0 };
  uint8_t uidLength = 0;

  if (!waitForCard(uid, &uidLength)) return;

  // --- Collect student info via Serial ---
  char name[17], studentId[17], course[17], enrollDate[17];

  Serial.println("\nEnter student details (max 16 chars each):");

  Serial.print("  Student Name : ");
  readSerialLine(name, 17);
  Serial.println(name);

  Serial.print("  Student ID   : ");
  readSerialLine(studentId, 17);
  Serial.println(studentId);

  Serial.print("  Course/Batch : ");
  readSerialLine(course, 17);
  Serial.println(course);

  Serial.print("  Enroll Date  : ");
  readSerialLine(enrollDate, 17);
  Serial.println(enrollDate);

  // --- Confirm ---
  Serial.println("\n  Writing to card...");

  bool ok = true;
  ok &= safeWrite(uid, uidLength, BLOCK_STUDENT_NAME, name);
  ok &= safeWrite(uid, uidLength, BLOCK_STUDENT_ID, studentId);
  ok &= safeWrite(uid, uidLength, BLOCK_COURSE_BATCH, course);
  ok &= safeWrite(uid, uidLength, BLOCK_ENROLL_DATE, enrollDate);

  // Initialize attendance counter to "0"
  ok &= safeWrite(uid, uidLength, BLOCK_LAST_ATTEND, "Never");
  ok &= safeWrite(uid, uidLength, BLOCK_ATTEND_COUNT, "0");

  if (ok) {
    Serial.println("\n[SUCCESS] Student enrolled! Card is ready for attendance.");
  } else {
    Serial.println("\n[WARNING] Some blocks failed to write. Check card and retry.");
  }
}


// ============================================================
//  MODE 2: ATTEND — Read card + log attendance
// ============================================================

void doAttend() {
  Serial.println("\n╔═════════════════════════════════════╗");
  Serial.println("║      MODE: ATTENDANCE CHECK-IN      ║");
  Serial.println("╚═════════════════════════════════════╝");

  uint8_t uid[7] = { 0 };
  uint8_t uidLength = 0;

  if (!waitForCard(uid, &uidLength)) return;

  // --- Read student data ---
  uint8_t data[16];
  char name[17], studentId[17], course[17], enrollDate[17];
  char lastAttend[17], attendCount[17];

  Serial.println("\n  Reading student data...");

  if (safeRead(uid, uidLength, BLOCK_STUDENT_NAME, data)) {
    blockToString(data, name, 17);
  } else {
    strcpy(name, "???");
  }

  if (safeRead(uid, uidLength, BLOCK_STUDENT_ID, data)) {
    blockToString(data, studentId, 17);
  } else {
    strcpy(studentId, "???");
  }

  if (safeRead(uid, uidLength, BLOCK_COURSE_BATCH, data)) {
    blockToString(data, course, 17);
  } else {
    strcpy(course, "???");
  }

  if (safeRead(uid, uidLength, BLOCK_ENROLL_DATE, data)) {
    blockToString(data, enrollDate, 17);
  } else {
    strcpy(enrollDate, "???");
  }

  if (safeRead(uid, uidLength, BLOCK_ATTEND_COUNT, data)) {
    blockToString(data, attendCount, 17);
  } else {
    strcpy(attendCount, "0");
  }

  // --- Display student info ---
  Serial.println("\n┌─────────────────────────────────┐");
  Serial.println("│      ATTENDANCE CONFIRMED ✓      │");
  Serial.println("├─────────────────────────────────┤");
  Serial.print("│  Name   : "); Serial.println(name);
  Serial.print("│  ID     : "); Serial.println(studentId);
  Serial.print("│  Course : "); Serial.println(course);
  Serial.print("│  Enroll : "); Serial.println(enrollDate);
  Serial.print("│  Count  : "); Serial.print(attendCount);
  Serial.println(" (before this check-in)");
  Serial.println("└─────────────────────────────────┘");

  // --- Update attendance data ---
  // Increment count
  int count = atoi(attendCount);
  count++;
  char newCount[17];
  snprintf(newCount, 17, "%d", count);

  // Update last attendance timestamp
  // (In production, use an RTC module for real timestamps)
  char timestamp[17];
  snprintf(timestamp, 17, "Checkin #%d", count);

  Serial.println("\n  Updating attendance record...");
  safeWrite(uid, uidLength, BLOCK_LAST_ATTEND, timestamp);
  safeWrite(uid, uidLength, BLOCK_ATTEND_COUNT, newCount);

  Serial.print("\n[LOGGED] Attendance #");
  Serial.print(count);
  Serial.print(" recorded for ");
  Serial.println(name);
}


// ============================================================
//  MODE 3: DUMP — Full memory dump
// ============================================================

void doDump() {
  Serial.println("\n╔═════════════════════════════════════╗");
  Serial.println("║      MODE: FULL MEMORY DUMP         ║");
  Serial.println("╚═════════════════════════════════════╝");

  uint8_t uid[7] = { 0 };
  uint8_t uidLength = 0;

  if (!waitForCard(uid, &uidLength)) return;

  Serial.println("\n  Dumping all 16 sectors...\n");

  for (uint8_t sector = 0; sector < 16; sector++) {
    uint8_t firstBlock = sector * 4;

    Serial.print("──── Sector ");
    Serial.print(sector);
    Serial.print(" (Blocks ");
    Serial.print(firstBlock);
    Serial.print("–");
    Serial.print(firstBlock + 3);
    Serial.println(") ────");

    // Authenticate
    uint8_t success = nfc.mifareclassic_AuthenticateBlock(uid, uidLength, firstBlock, 0, keyA);
    if (!success) {
      Serial.println("  AUTH FAILED — skipping sector\n");
      continue;
    }

    // Read all 4 blocks
    for (uint8_t b = 0; b < 4; b++) {
      uint8_t block = firstBlock + b;
      uint8_t data[16];

      success = nfc.mifareclassic_ReadDataBlock(block, data);

      Serial.print("  B");
      if (block < 10) Serial.print("0");
      Serial.print(block);

      if (block == 0) Serial.print(" [MFR]  ");
      else if (block % 4 == 3) Serial.print(" [TRL]  ");
      else Serial.print(" [DAT]  ");

      if (success) {
        // HEX
        for (int i = 0; i < 16; i++) {
          if (data[i] < 0x10) Serial.print("0");
          Serial.print(data[i], HEX);
          Serial.print(" ");
        }

        // ASCII
        Serial.print("|");
        for (int i = 0; i < 16; i++) {
          Serial.print(isprint(data[i]) ? (char)data[i] : '.');
        }
        Serial.println("|");
      } else {
        Serial.println("READ FAILED");
      }
    }
    Serial.println();
  }
}


// ============================================================
//  MODE 4: ERASE — Zero-fill student data blocks
// ============================================================

void doErase() {
  Serial.println("\n╔═════════════════════════════════════╗");
  Serial.println("║      MODE: ERASE STUDENT DATA       ║");
  Serial.println("╚═════════════════════════════════════╝");

  uint8_t uid[7] = { 0 };
  uint8_t uidLength = 0;

  if (!waitForCard(uid, &uidLength)) return;

  Serial.println("\n  ⚠  This will erase all student data blocks!");
  Serial.println("  Type 'YES' to confirm:");
  Serial.print("  > ");

  char confirm[5];
  readSerialLine(confirm, 5);
  Serial.println(confirm);

  if (strcmp(confirm, "YES") != 0) {
    Serial.println("  [CANCELLED] Erase aborted.");
    return;
  }

  Serial.println("  Erasing...");

  // Zero-fill all student data blocks
  uint8_t blocksToErase[] = {
    BLOCK_STUDENT_NAME,
    BLOCK_STUDENT_ID,
    BLOCK_COURSE_BATCH,
    BLOCK_ENROLL_DATE,
    BLOCK_LAST_ATTEND,
    BLOCK_ATTEND_COUNT
  };
  uint8_t numBlocks = sizeof(blocksToErase) / sizeof(blocksToErase[0]);

  uint8_t zeros[16] = { 0 };

  for (uint8_t i = 0; i < numBlocks; i++) {
    uint8_t block = blocksToErase[i];

    if (!isSafeBlock(block)) continue;  // Extra safety
    if (!authenticateBlock(uid, uidLength, block)) continue;

    uint8_t success = nfc.mifareclassic_WriteDataBlock(block, zeros);
    Serial.print("  Block ");
    Serial.print(block);
    Serial.println(success ? " — ERASED ✓" : " — ERASE FAILED ✗");
  }

  Serial.println("\n[DONE] Student data erased. Card is blank.");
}


// ============================================================
//  MENU
// ============================================================

void showMenu() {
  Serial.println();
  Serial.println("╔═════════════════════════════════════╗");
  Serial.println("║    RFID ATTENDANCE SYSTEM v1.0      ║");
  Serial.println("║    PN532 + MIFARE Classic 1K        ║");
  Serial.println("╠═════════════════════════════════════╣");
  Serial.println("║  [1] ENROLL  — Register new student ║");
  Serial.println("║  [2] ATTEND  — Check-in attendance  ║");
  Serial.println("║  [3] DUMP    — Full memory dump     ║");
  Serial.println("║  [4] ERASE   — Clear student data   ║");
  Serial.println("╚═════════════════════════════════════╝");
  Serial.print("Select mode (1-4): ");
}


// ============================================================
//  SETUP
// ============================================================

void setup() {
  Serial.begin(115200);
  delay(2000);

  Serial.println();
  Serial.println("╔═════════════════════════════════════════════╗");
  Serial.println("║  RFID Attendance Terminal — Initializing... ║");
  Serial.println("║  ESP32 + PN532 (I2C: SDA=21, SCL=22)       ║");
  Serial.println("╚═════════════════════════════════════════════╝");

  // --- Initialize I2C ---
  Wire.begin(SDA_PIN, SCL_PIN);

  // --- Initialize PN532 ---
  nfc.begin();

  uint32_t versiondata = nfc.getFirmwareVersion();
  if (!versiondata) {
    Serial.println("\n[FATAL] PN532 not found!");
    Serial.println("  Check wiring:");
    Serial.println("    SDA → GPIO 21");
    Serial.println("    SCL → GPIO 22");
    Serial.println("    VCC → 3.3V");
    Serial.println("    GND → GND");
    Serial.println("  Also check I2C DIP switch on PN532 module.");
    while (1) delay(10);
  }

  Serial.print("\n[INIT] PN5");
  Serial.print((versiondata >> 24) & 0xFF, HEX);
  Serial.print(" | Firmware v");
  Serial.print((versiondata >> 16) & 0xFF, DEC);
  Serial.print(".");
  Serial.println((versiondata >> 8) & 0xFF, DEC);

  nfc.SAMConfig();
  Serial.println("[INIT] SAM configured. System ready.\n");

  showMenu();
}


// ============================================================
//  LOOP
// ============================================================

void loop() {
  if (Serial.available()) {
    char choice = Serial.read();

    // Consume any trailing newline/carriage return
    while (Serial.available() && (Serial.peek() == '\n' || Serial.peek() == '\r')) {
      Serial.read();
    }

    switch (choice) {
      case '1':
        doEnroll();
        showMenu();
        break;
      case '2':
        doAttend();
        showMenu();
        break;
      case '3':
        doDump();
        showMenu();
        break;
      case '4':
        doErase();
        showMenu();
        break;
      default:
        Serial.println("\n[?] Invalid option. Enter 1, 2, 3, or 4.");
        showMenu();
        break;
    }
  }
}
