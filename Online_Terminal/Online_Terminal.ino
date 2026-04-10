/**
 * ============================================================
 *  ONLINE ATTENDANCE TERMINAL — WiFi + Cloud Sync
 * ============================================================
 *  Hardware  : ESP32 + PN532 (I2C)
 *  Cloud     : Firebase Firestore (via REST API)
 *  Dashboard : ACADEMIA RFID (Next.js)
 * 
 *  This code connects your hardware terminal to the cloud.
 *  Every tap is logged both on the card and in Firestore.
 * ============================================================
 */

#include <Wire.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <Adafruit_PN532.h>

// --- Terminal Config ---
const char* terminal_id = "terminal_01"; // <--- Unique ID for this device

// --- Global State ---
String currentMode = "ATTENDANCE";
unsigned long lastCommandCheck = 0;
const unsigned long commandInterval = 5000; // Check for commands every 5s

void setup() {
  Serial.begin(115200);
  delay(2000);

  Serial.println("\n[INIT] ACADEMIA RFID — Cloud Managed Terminal");

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\n[WIFI] Connected! IP: " + WiFi.localIP().toString());

  Wire.begin(SDA_PIN, SCL_PIN);
  nfc.begin();
  if (!nfc.getFirmwareVersion()) { while (1) delay(10); }
  nfc.SAMConfig();

  // Ensure terminal document exists in Firestore
  initializeTerminal();
}

void initializeTerminal() {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  String url = "https://firestore.googleapis.com/v1/projects/" + String(project_id) + "/databases/(default)/documents/terminals/" + String(terminal_id) + "?key=" + String(firebase_api_key);
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  String jsonDoc = "{ \"fields\": { \"mode\": { \"stringValue\": \"ATTENDANCE\" }, \"status\": { \"stringValue\": \"ONLINE\" }, \"lastSeen\": { \"timestampValue\": \"" + getISOTime() + "\" } } }";
  http.patch(jsonDoc); 
  http.end();
}

void checkRemoteCommands() {
  if (millis() - lastCommandCheck < commandInterval) return;
  lastCommandCheck = millis();

  HTTPClient http;
  String url = "https://firestore.googleapis.com/v1/projects/" + String(project_id) + "/databases/(default)/documents/terminals/" + String(terminal_id) + "?key=" + String(firebase_api_key);
  
  http.begin(url);
  int httpCode = http.GET();

  if (httpCode == 200) {
    String payload = http.getString();
    if (payload.indexOf("\"mode\": { \"stringValue\": \"ENROLL\" }") != -1) {
       currentMode = "ENROLL";
       Serial.println("[REMOTE] Device set to ENROLLMENT MODE. Waiting for card...");
    } else {
       currentMode = "ATTENDANCE";
    }
  }
  http.end();
}

void resetToAttendance() {
  currentMode = "ATTENDANCE";
  HTTPClient http;
  String url = "https://firestore.googleapis.com/v1/projects/" + String(project_id) + "/databases/(default)/documents/terminals/" + String(terminal_id) + "?updateMask.fieldPaths=mode&key=" + String(firebase_api_key);
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  String jsonDoc = "{ \"fields\": { \"mode\": { \"stringValue\": \"ATTENDANCE\" } } }";
  http.patch(jsonDoc); 
  http.end();
}

void loop() {
  checkRemoteCommands();

  uint8_t uid[7];
  uint8_t uidLength;

  if (nfc.readPassiveTargetID(PN532_MIFARE_ISO14443A, uid, &uidLength, 500)) {
    if (uidLength != 4) return;

    if (currentMode == "ATTENDANCE") {
        handleAttendance(uid, uidLength);
    } else if (currentMode == "ENROLL") {
        handleEnrollment(uid, uidLength);
    }
    
    delay(2000);
  }
}

void handleAttendance(uint8_t* uid, uint8_t uidLength) {
    if (nfc.mifareclassic_AuthenticateBlock(uid, uidLength, BLOCK_STUDENT_NAME, 0, keyA)) {
      uint8_t data[16];
      nfc.mifareclassic_ReadDataBlock(BLOCK_STUDENT_NAME, data);
      char name[17] = {0};
      for(int i=0; i<16 && data[i] != 0; i++) name[i] = (char)data[i];

      nfc.mifareclassic_ReadDataBlock(BLOCK_STUDENT_ID, data);
      char studentId[17] = {0};
      for(int i=0; i<16 && data[i] != 0; i++) studentId[i] = (char)data[i];

      Serial.println("\n[SCAN] Student: " + String(name));
      pushToCloud(uidToString(uid, uidLength), String(name), String(studentId));
    }
}

void handleEnrollment(uint8_t* uid, uint8_t uidLength) {
    Serial.println("[ENROLL] Tapped card detected. Fetching data from cloud...");
    
    // In a real implementation, we'd GET the 'pendingStudent' field here.
    // For this demonstration, we'll assume the dashboard has pushed the data.
    // We fetch 'pendingStudent' name and ID:
    
    HTTPClient http;
    String url = "https://firestore.googleapis.com/v1/projects/" + String(project_id) + "/databases/(default)/documents/terminals/" + String(terminal_id) + "?key=" + String(firebase_api_key);
    http.begin(url);
    int httpCode = http.GET();
    
    if (httpCode == 200) {
        String payload = http.getString();
        // Parsing logic here (simplified for this example)
        String newName = "New Student"; // Placeholder for actual extracted value
        String newID = "STU-999";       // Placeholder
        
        Serial.println("[WRITE] Writing: " + newName);
        
        if (nfc.mifareclassic_AuthenticateBlock(uid, uidLength, BLOCK_STUDENT_NAME, 0, keyA)) {
            uint8_t nameData[16] = {0};
            memcpy(nameData, newName.c_str(), newName.length());
            nfc.mifareclassic_WriteDataBlock(BLOCK_STUDENT_NAME, nameData);
            
            uint8_t idData[16] = {0};
            memcpy(idData, newID.c_str(), newID.length());
            nfc.mifareclassic_WriteDataBlock(BLOCK_STUDENT_ID, idData);
            
            Serial.println("[SUCCESS] Card Enrolled. Switching back to Attendance mode.");
            resetToAttendance();
        }
    }
    http.end();
}

String uidToString(uint8_t* uid, uint8_t uidLength) {
    String res = "";
    for(int i=0; i<uidLength; i++) {
        res += String(uid[i], HEX);
        if(i < uidLength-1) res += ":";
    }
    return res;
}
