#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <ctype.h>
#include "allocator.h"
#include "include/allocation_engine.h"

#define MAX_STDIN_BUFFER 131072
#define MAX_BATCH_REQUESTS 64

/**
 * Helper to trim whitespace in-place
 */
static char *trim_whitespace(char *str) {
    char *end;
    while (isspace((unsigned char)*str)) str++;
    if (*str == 0) return str;
    end = str + strlen(str) - 1;
    while (end > str && isspace((unsigned char)*end)) end--;
    end[1] = '\0';
    return str;
}

/**
 * Extracts a string value for a given key from a JSON fragment.
 */
static bool extractJsonString(const char *json, const char *key, char *dest, size_t maxLen) {
    char pattern[128];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);

    const char *pos = strstr(json, pattern);
    if (!pos) return false;

    pos += strlen(pattern);
    while (*pos == ' ' || *pos == ':' || *pos == '\t') pos++;

    if (*pos == '"') {
        pos++;
        size_t idx = 0;
        while (*pos && *pos != '"' && idx < maxLen - 1) {
            dest[idx++] = *pos++;
        }
        dest[idx] = '\0';
        return true;
    }
    return false;
}

/**
 * Extracts an integer value for a given key from a JSON fragment.
 */
static bool extractJsonInt(const char *json, const char *key, int *dest) {
    char pattern[128];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);

    const char *pos = strstr(json, pattern);
    if (!pos) return false;

    pos += strlen(pattern);
    while (*pos == ' ' || *pos == ':' || *pos == '\t') pos++;

    if (isdigit((unsigned char)*pos) || *pos == '-') {
        *dest = atoi(pos);
        return true;
    }
    return false;
}

static bool extractJsonDouble(const char *json, const char *key, double *dest) {
    char pattern[128];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);

    const char *pos = strstr(json, pattern);
    if (!pos) return false;

    pos += strlen(pattern);
    while (*pos == ' ' || *pos == ':' || *pos == '\t') pos++;

    if (isdigit((unsigned char)*pos) || *pos == '-' || *pos == '.') {
        *dest = atof(pos);
        return true;
    }
    return false;
}

static bool extractJsonBool(const char *json, const char *key, bool *dest) {
    char pattern[128];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);

    const char *pos = strstr(json, pattern);
    if (!pos) return false;

    pos += strlen(pattern);
    while (*pos == ' ' || *pos == ':' || *pos == '\t') pos++;

    if (strncmp(pos, "true", 4) == 0) {
        *dest = true;
        return true;
    }
    if (strncmp(pos, "false", 5) == 0) {
        *dest = false;
        return true;
    }
    return false;
}

/**
 * Escapes quotes/backslashes for safe JSON string emission.
 */
static void printJsonEscaped(const char *str) {
    putchar('"');
    if (str) {
        for (const char *p = str; *p; p++) {
            if (*p == '"' || *p == '\\') {
                putchar('\\');
            }
            if ((unsigned char)*p >= 32) {
                putchar(*p);
            }
        }
    }
    putchar('"');
}

/**
 * Parses a single JSON object into a PatientRequest struct.
 */
static bool parseSingleRequest(const char *jsonObj, PatientRequest *outReq, int defaultId, int seq) {
    if (!jsonObj || !outReq) return false;
    memset(outReq, 0, sizeof(*outReq));

    outReq->requestId = defaultId;
    outReq->arrivalSeq = seq;
    outReq->allowCompatible = true;

    int idVal = 0;
    if (extractJsonInt(jsonObj, "requestId", &idVal) || extractJsonInt(jsonObj, "id", &idVal)) {
        outReq->requestId = idVal;
    }

    int seqVal = 0;
    if (extractJsonInt(jsonObj, "arrivalSeq", &seqVal)) {
        outReq->arrivalSeq = seqVal;
    }

    char pName[64] = "Anonymous";
    if (extractJsonString(jsonObj, "patientName", pName, sizeof(pName)) ||
        extractJsonString(jsonObj, "name", pName, sizeof(pName)) ||
        extractJsonString(jsonObj, "patient", pName, sizeof(pName))) {
        strncpy(outReq->patientName, pName, sizeof(outReq->patientName) - 1);
    } else {
        strncpy(outReq->patientName, pName, sizeof(outReq->patientName) - 1);
    }

    char rType[64] = "Blood";
    if (extractJsonString(jsonObj, "resourceType", rType, sizeof(rType)) ||
        extractJsonString(jsonObj, "resource", rType, sizeof(rType))) {
        strncpy(outReq->resourceType, rType, sizeof(outReq->resourceType) - 1);
    } else {
        strncpy(outReq->resourceType, rType, sizeof(outReq->resourceType) - 1);
    }

    char bGroup[16] = "";
    if (extractJsonString(jsonObj, "bloodGroup", bGroup, sizeof(bGroup))) {
        strncpy(outReq->bloodGroup, bGroup, sizeof(outReq->bloodGroup) - 1);
    }

    char bComp[32] = "Whole Blood";
    if (extractJsonString(jsonObj, "bloodComponent", bComp, sizeof(bComp))) {
        strncpy(outReq->bloodComponent, bComp, sizeof(outReq->bloodComponent) - 1);
    } else {
        strncpy(outReq->bloodComponent, bComp, sizeof(outReq->bloodComponent) - 1);
    }

    char hosp[64] = "";
    if (extractJsonString(jsonObj, "hospital", hosp, sizeof(hosp)) ||
        extractJsonString(jsonObj, "originHospital", hosp, sizeof(hosp)) ||
        extractJsonString(jsonObj, "location", hosp, sizeof(hosp))) {
        strncpy(outReq->hospital, hosp, sizeof(outReq->hospital) - 1);
    }

    char prioStr[32] = "High";
    if (extractJsonString(jsonObj, "priority", prioStr, sizeof(prioStr))) {
        outReq->priority = stringToPriority(prioStr);
    } else {
        outReq->priority = PRIORITY_HIGH;
    }

    int qty = 1;
    if (extractJsonInt(jsonObj, "quantity", &qty)) {
        outReq->quantity = (qty > 0) ? qty : 1;
    } else {
        outReq->quantity = 1;
    }

    bool compat = true;
    if (extractJsonBool(jsonObj, "allowCompatible", &compat)) {
        outReq->allowCompatible = compat;
    }

    int exclId = 0;
    if (extractJsonInt(jsonObj, "excludeHospitalId", &exclId)) {
        outReq->excludeHospitalId = exclId;
    }

    int tgtId = 0;
    if (extractJsonInt(jsonObj, "targetHospitalId", &tgtId)) {
        outReq->targetHospitalId = tgtId;
    }

    return true;
}

/**
 * Finds the matching closing bracket ']' for an opening '[' respecting strings.
 */
static const char *findArrayEnd(const char *start) {
    if (!start || *start != '[') return NULL;
    int depth = 0;
    bool inStr = false;
    for (const char *p = start; *p; p++) {
        if (*p == '"' && (p == start || *(p - 1) != '\\')) {
            inStr = !inStr;
        } else if (!inStr) {
            if (*p == '[') depth++;
            else if (*p == ']') {
                depth--;
                if (depth == 0) return p;
            }
        }
    }
    return NULL;
}

/**
 * Loads optional custom inventory records from stdin JSON `"inventory": [ {...}, ... ]`.
 */
static void loadInventoryOverrides(const char *json) {
    const char *invKey = strstr(json, "\"inventory\"");
    if (!invKey) return;
    const char *arrStart = strchr(invKey, '[');
    const char *arrEnd = findArrayEnd(arrStart);
    if (!arrStart || !arrEnd) return;

    /* Caller provided live inventory snapshot: replace sample seed data cleanly */
    initHashMap();

    const char *cursor = arrStart + 1;
    while (cursor < arrEnd) {
        const char *objStart = strchr(cursor, '{');
        if (!objStart || objStart > arrEnd) break;
        const char *objEnd = strchr(objStart, '}');
        if (!objEnd || objEnd > arrEnd) break;

        size_t len = (size_t)(objEnd - objStart + 1);
        if (len < 1024) {
            char buf[1024];
            strncpy(buf, objStart, len);
            buf[len] = '\0';

            char key[64] = "";
            char hName[64] = "Facility";
            int hId = 0;
            int stock = 0;
            int maxCap = 0;
            bool isBlood = false;
            bool isBed = false;

            extractJsonString(buf, "key", key, sizeof(key));
            extractJsonString(buf, "hospitalName", hName, sizeof(hName));
            extractJsonInt(buf, "hospitalId", &hId);
            extractJsonInt(buf, "stock", &stock);
            extractJsonInt(buf, "maxCapacity", &maxCap);
            extractJsonBool(buf, "isBlood", &isBlood);
            extractJsonBool(buf, "isBed", &isBed);

            if (strlen(key) > 0 && hId > 0) {
                if (findHospitalIndex(hId) == -1) {
                    addHospitalVertex(hId, hName, 12.87f, 74.85f);
                }
                setHospitalResourceRecord(key, hId, hName, stock, maxCap, isBlood, isBed);
            }
        }
        cursor = objEnd + 1;
    }
}

/**
 * Loads optional dynamic hospital vertices `"hospitals": [ {"id":8,"name":"...","latitude":...,"longitude":...}, ... ]`.
 */
static void loadHospitalOverrides(const char *json) {
    const char *hospKey = strstr(json, "\"hospitals\"");
    if (!hospKey) return;
    const char *arrStart = strchr(hospKey, '[');
    const char *arrEnd = findArrayEnd(arrStart);
    if (!arrStart || !arrEnd) return;

    const char *cursor = arrStart + 1;
    while (cursor < arrEnd) {
        const char *objStart = strchr(cursor, '{');
        if (!objStart || objStart > arrEnd) break;
        const char *objEnd = strchr(objStart, '}');
        if (!objEnd || objEnd > arrEnd) break;

        size_t len = (size_t)(objEnd - objStart + 1);
        if (len < 512) {
            char buf[512];
            strncpy(buf, objStart, len);
            buf[len] = '\0';

            int hId = 0;
            char hName[64] = "Hospital";
            double lat = 12.87, lon = 74.85;
            extractJsonInt(buf, "id", &hId);
            extractJsonString(buf, "name", hName, sizeof(hName));
            extractJsonDouble(buf, "latitude", &lat);
            extractJsonDouble(buf, "longitude", &lon);

            if (hId > 0) {
                addHospitalVertex(hId, hName, (float)lat, (float)lon);
            }
        }
        cursor = objEnd + 1;
    }
}

/**
 * Loads optional live road travel times `"roads": [ {"from":1,"to":2,"distance":3,"travelTime":7}, ... ]`.
 */
static void loadRoadOverrides(const char *json) {
    const char *roadsKey = strstr(json, "\"roads\"");
    if (!roadsKey) return;
    const char *arrStart = strchr(roadsKey, '[');
    const char *arrEnd = findArrayEnd(arrStart);
    if (!arrStart || !arrEnd) return;

    const char *cursor = arrStart + 1;
    while (cursor < arrEnd) {
        const char *objStart = strchr(cursor, '{');
        if (!objStart || objStart > arrEnd) break;
        const char *objEnd = strchr(objStart, '}');
        if (!objEnd || objEnd > arrEnd) break;

        size_t len = (size_t)(objEnd - objStart + 1);
        if (len < 512) {
            char buf[512];
            strncpy(buf, objStart, len);
            buf[len] = '\0';

            int fromId = 0, toId = 0, dist = 0, tTime = 0;
            extractJsonInt(buf, "from", &fromId);
            extractJsonInt(buf, "to", &toId);
            extractJsonInt(buf, "distance", &dist);
            extractJsonInt(buf, "travelTime", &tTime);

            if (fromId > 0 && toId > 0 && tTime > 0) {
                addRoadWithTime(fromId, toId, dist > 0 ? dist : 1, tTime);
            }
        }
        cursor = objEnd + 1;
    }
}

int main(void) {
    // =========================================================================
    // 1. READ INPUT JSON FROM STDIN
    // =========================================================================
    char *input_buffer = (char *)malloc(MAX_STDIN_BUFFER);
    size_t total_bytes = 0;
    size_t bytes_read = 0;

    if (input_buffer) {
        while ((bytes_read = fread(input_buffer + total_bytes, 1, MAX_STDIN_BUFFER - 1 - total_bytes, stdin)) > 0) {
            total_bytes += bytes_read;
            if (total_bytes >= MAX_STDIN_BUFFER - 1) break;
        }
        input_buffer[total_bytes] = '\0';
    }

    // =========================================================================
    // 2. INITIALIZE ENGINE & APPLY OPTIONAL COST WEIGHTS / OVERRIDES
    // =========================================================================
    initializeAllocationEngine();

    PatientRequest requestBatch[MAX_BATCH_REQUESTS];
    int requestCount = 0;
    bool demoMode = false;

    if (input_buffer && total_bytes > 0) {
        char *trimmed = trim_whitespace(input_buffer);

        double alphaVal = 1.0, betaVal = 10.0;
        if (extractJsonDouble(trimmed, "alpha", &alphaVal) || extractJsonDouble(trimmed, "beta", &betaVal)) {
            setCostWeights(alphaVal, betaVal);
        }
        extractJsonBool(trimmed, "demo", &demoMode);
        loadHospitalOverrides(trimmed);
        loadInventoryOverrides(trimmed);
        loadRoadOverrides(trimmed);

        // Check for `"requests": [ ... ]` or a top-level array `[ ... ]`
        const char *reqKey = strstr(trimmed, "\"requests\"");
        const char *arrayStart = reqKey ? strchr(reqKey, '[') : (trimmed[0] == '[' ? trimmed : NULL);
        const char *arrayEnd = findArrayEnd(arrayStart);

        if (arrayStart && arrayEnd && arrayEnd > arrayStart) {
            const char *cursor = arrayStart + 1;
            while (cursor < arrayEnd && requestCount < MAX_BATCH_REQUESTS) {
                const char *objStart = strchr(cursor, '{');
                if (!objStart || objStart > arrayEnd) break;

                const char *objEnd = strchr(objStart, '}');
                if (!objEnd || objEnd > arrayEnd) break;

                size_t objLen = (size_t)(objEnd - objStart + 1);
                char objBuf[1024];
                if (objLen < sizeof(objBuf)) {
                    strncpy(objBuf, objStart, objLen);
                    objBuf[objLen] = '\0';

                    PatientRequest req;
                    if (parseSingleRequest(objBuf, &req, 101 + requestCount, requestCount + 1)) {
                        requestBatch[requestCount++] = req;
                    }
                }
                cursor = objEnd + 1;
            }
        } else if (trimmed[0] == '{') {
            PatientRequest req;
            if (parseSingleRequest(trimmed, &req, 101, 1)) {
                requestBatch[requestCount++] = req;
            }
        }
    }

    if (input_buffer) {
        free(input_buffer);
    }

    // Only load benchmark demo requests if stdin was empty or demo=true was requested
    if (requestCount == 0 || demoMode) {
        PatientRequest r1 = {0}, r2 = {0}, r3 = {0}, r4 = {0}, r5 = {0};

        r1.requestId = 101; r1.arrivalSeq = 1; r1.allowCompatible = true;
        strncpy(r1.patientName, "Ramesh Gowda", sizeof(r1.patientName) - 1);
        strncpy(r1.resourceType, "O- Blood", sizeof(r1.resourceType) - 1);
        strncpy(r1.bloodGroup, "O-", sizeof(r1.bloodGroup) - 1);
        strncpy(r1.hospital, "Indiana Hospital & Heart Institute", sizeof(r1.hospital) - 1);
        r1.priority = PRIORITY_CRITICAL;
        r1.quantity = 2;

        r2.requestId = 102; r2.arrivalSeq = 2; r2.allowCompatible = true;
        strncpy(r2.patientName, "Sunitha Nair", sizeof(r2.patientName) - 1);
        strncpy(r2.resourceType, "Insulin", sizeof(r2.resourceType) - 1);
        strncpy(r2.hospital, "KMC Hospital (Hampankatta & Attavar)", sizeof(r2.hospital) - 1);
        r2.priority = PRIORITY_HIGH;
        r2.quantity = 5;

        r3.requestId = 103; r3.arrivalSeq = 3; r3.allowCompatible = true;
        strncpy(r3.patientName, "Imran Pasha", sizeof(r3.patientName) - 1);
        strncpy(r3.resourceType, "ICU Bed", sizeof(r3.resourceType) - 1);
        strncpy(r3.hospital, "A.J. Hospital & Research Centre", sizeof(r3.hospital) - 1);
        r3.priority = PRIORITY_MEDIUM;
        r3.quantity = 1;

        r4.requestId = 104; r4.arrivalSeq = 4; r4.allowCompatible = true;
        strncpy(r4.patientName, "Venkatesh Rao", sizeof(r4.patientName) - 1);
        strncpy(r4.resourceType, "Ventilator", sizeof(r4.resourceType) - 1);
        strncpy(r4.hospital, "Father Muller Hospital", sizeof(r4.hospital) - 1);
        r4.priority = PRIORITY_HIGH;
        r4.quantity = 1;

        r5.requestId = 105; r5.arrivalSeq = 5; r5.allowCompatible = true;
        strncpy(r5.patientName, "Fatima Begum", sizeof(r5.patientName) - 1);
        strncpy(r5.resourceType, "Rare Antidote", sizeof(r5.resourceType) - 1);
        strncpy(r5.hospital, "Unity Hospital", sizeof(r5.hospital) - 1);
        r5.priority = PRIORITY_LOW;
        r5.quantity = 1;

        requestBatch[0] = r1;
        requestBatch[1] = r2;
        requestBatch[2] = r3;
        requestBatch[3] = r4;
        requestBatch[4] = r5;
        requestCount = 5;
    }

    // =========================================================================
    // 3. CALL processRequests() ON THE ALLOCATION ENGINE
    // =========================================================================
    processRequests(requestBatch, requestCount);

    // =========================================================================
    // 4. RETURN AllocationResult AS JSON TO STDOUT
    // =========================================================================
    int processedTotal = getProcessedRequestCount();
    int successfulTotal = getSuccessfulAllocationCount();
    int failedTotal = getFailedAllocationCount();
    int resultCount = getAllocationResultCount();
    const AllocationResult *results = getAllocationResults();

    printf("{\n");
    printf("  \"success\": true,\n");
    printf("  \"processedRequests\": %d,\n", processedTotal);
    printf("  \"successfulAllocations\": %d,\n", successfulTotal);
    printf("  \"queuedOrFailed\": %d,\n", failedTotal);
    printf("  \"results\": [\n");

    for (int i = 0; i < resultCount; i++) {
        printf("    {\n");
        printf("      \"requestId\": %d,\n", results[i].requestId);
        printf("      \"hospitalId\": %d,\n", results[i].hospitalId);
        printf("      \"patientName\": "); printJsonEscaped(results[i].patientName); printf(",\n");
        printf("      \"hospital\": "); printJsonEscaped(results[i].assignedHospital); printf(",\n");
        printf("      \"resource\": "); printJsonEscaped(results[i].allocatedResource); printf(",\n");
        printf("      \"matchedResource\": "); printJsonEscaped(results[i].matchedResource); printf(",\n");
        printf("      \"quantity\": %d,\n", results[i].quantity);
        printf("      \"distance\": %d,\n", results[i].distance);
        printf("      \"travelTime\": %d,\n", results[i].travelTime);
        printf("      \"stockRatio\": %.4f,\n", results[i].stockRatio);
        printf("      \"cost\": %.4f,\n", results[i].cost);
        printf("      \"priority\": "); printJsonEscaped(results[i].priority); printf(",\n");
        printf("      \"status\": "); printJsonEscaped(results[i].allocationStatus); printf(",\n");
        printf("      \"reason\": "); printJsonEscaped(results[i].reason); printf("\n");
        printf("    }%s\n", (i < resultCount - 1) ? "," : "");
    }

    printf("  ]\n");
    printf("}\n");

    fflush(stdout);

    return 0;
}
