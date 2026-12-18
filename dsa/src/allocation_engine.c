#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <time.h>
#include <stdarg.h>
#include "../include/allocation_engine.h"

/**
 * ============================================================================
 * MEDALLOC MASTER ALLOCATION ENGINE
 * ============================================================================
 * 
 * Orchestrates the full emergency allocation workflow by coordinating 5
 * independent DSA modules without duplicating algorithm logic:
 * 
 * 1. Priority Queue (Max Heap) -> Orders incoming requests by triage level.
 * 2. Hash Map (Separate Chaining) -> O(1) inventory and facility lookup.
 * 3. Network Graph (Adjacency List) -> Geographic representation of hospital hubs.
 * 4. Dijkstra's Algorithm (Min Heap) -> Computes shortest travel road distances.
 * 5. Bipartite Matching (Kuhn's Algorithm) -> Optimally pairs patients with facilities.
 * 
 * Dynamic Updates:
 * - Following a confirmed allocation, the hospital inventory is decremented
 *   immediately in the Hash Map to ensure subsequent triage decisions use live stock.
 * - Every step (triage, candidate search, pathfinding, matching, inventory update)
 *   is recorded in an internal audit log with timestamps.
 */

/* Internal Engine State */
static AllocationResult g_results[MAX_ALLOCATION_RESULTS];
static int g_resultCount = 0;
static int g_processedCount = 0;
static int g_successfulCount = 0;
static int g_failedCount = 0;

static char g_logs[MAX_LOG_MESSAGES][LOG_LINE_LENGTH];
static int g_logCount = 0;
static bool g_engineInitialized = false;
static double g_alpha = 1.0;
static double g_beta = 10.0;

void setCostWeights(double alpha, double beta) {
    if (alpha >= 0.0) g_alpha = alpha;
    if (beta >= 0.0) g_beta = beta;
}

/**
 * Generates an ISO-8601 or formatted timestamp string.
 */
static void getCurrentTimestamp(char *buffer, size_t maxLen) {
    time_t now = time(NULL);
    struct tm *tm_info = localtime(&now);
    if (tm_info) {
        strftime(buffer, maxLen, "%Y-%m-%d %H:%M:%S", tm_info);
    } else {
        strncpy(buffer, "2026-10-17 09:30:00", maxLen - 1);
        buffer[maxLen - 1] = '\0';
    }
}

/**
 * Records an execution message in the internal engine audit log.
 */
static void appendLog(const char *format, ...) {
    char timeStr[64];
    getCurrentTimestamp(timeStr, sizeof(timeStr));

    char message[LOG_LINE_LENGTH];
    va_list args;
    va_start(args, format);
    vsnprintf(message, sizeof(message), format, args);
    va_end(args);

    if (g_logCount < MAX_LOG_MESSAGES) {
        snprintf(g_logs[g_logCount], sizeof(g_logs[g_logCount]), "[%s] %s", timeStr, message);
        g_logCount++;
    }

    // Also mirror to stderr for real-time observability
    fprintf(stderr, "[Engine %s] %s\n", timeStr, message);
    fflush(stderr);
}

/**
 * Resolves a hospital's display name from its ID using the Graph module.
 */
static const char *resolveHospitalName(int hospitalId) {
    Graph *g = getGraph();
    if (g) {
        int idx = findHospitalIndex(hospitalId);
        if (idx >= 0 && idx < g->numNodes) {
            return g->hospitals[idx].hospitalName;
        }
    }

    switch (hospitalId) {
        case 1: return "Indiana Hospital & Heart Institute";
        case 2: return "KMC Hospital (Hampankatta & Attavar)";
        case 3: return "A.J. Hospital & Research Centre";
        case 4: return "Father Muller Hospital";
        case 5: return "Yenepoya Speciality Hospital";
        case 6: return "Justice K.S. Hegde Charitable Hospital";
        case 7: return "Unity Hospital";
        default: return "Unknown Facility";
    }
}

/**
 * Resolves patient origin hospital node ID from request location.
 * The lookup is data-driven: it matches against the live graph node names so
 * that renaming a facility in the network graph is enough to keep this in sync.
 */
static int resolvePatientOrigin(const PatientRequest *req) {
    if (!req) return 1;

    // Check if hospital string matches a known facility
    if (strlen(req->hospital) > 0) {
        Graph *g = getGraph();
        if (g) {
            for (int i = 0; i < g->numNodes; i++) {
                if (strcasecmp(g->hospitals[i].hospitalName, req->hospital) == 0) {
                    return g->hospitals[i].hospitalId;
                }
            }
        }

        // Fall back to a raw numeric node identifier
        if (strcmp(req->hospital, "1") == 0) return 1;
        if (strcmp(req->hospital, "2") == 0) return 2;
        if (strcmp(req->hospital, "3") == 0) return 3;
        if (strcmp(req->hospital, "4") == 0) return 4;
        if (strcmp(req->hospital, "5") == 0) return 5;
        if (strcmp(req->hospital, "6") == 0) return 6;
        if (strcmp(req->hospital, "7") == 0) return 7;
        if (strcmp(req->hospital, "8") == 0) return 8;
    }

    // Default to node 1 (Indiana Hospital & Heart Institute - dispatch hub)
    return 1;
}

/**
 * Checks whether a key is a blood group identifier.
 */
static bool isBloodGroupKey(const char *key) {
    if (!key) return false;
    const char *groups[] = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"};
    for (int i = 0; i < 8; i++) {
        if (strcasecmp(key, groups[i]) == 0) return true;
    }
    return false;
}

/**
 * Returns clinically compatible donor blood groups for RBC/Whole Blood in priority order
 * (exact match first, then compatible substitutes ending with O- universal donor).
 */
static int getCompatibleBloodGroups(const char *requested, const char *outGroups[], int maxGroups) {
    if (!requested || maxGroups <= 0) return 0;

    static const char *compABPos[] = {"AB+", "A+", "B+", "O+", "AB-", "A-", "B-", "O-"};
    static const char *compABNeg[] = {"AB-", "A-", "B-", "O-"};
    static const char *compAPos[]  = {"A+", "A-", "O+", "O-"};
    static const char *compANeg[]  = {"A-", "O-"};
    static const char *compBPos[]  = {"B+", "B-", "O+", "O-"};
    static const char *compBNeg[]  = {"B-", "O-"};
    static const char *compOPos[]  = {"O+", "O-"};
    static const char *compONeg[]  = {"O-"};

    const char **src = NULL;
    int len = 0;

    if (strcasecmp(requested, "AB+") == 0) { src = compABPos; len = 8; }
    else if (strcasecmp(requested, "AB-") == 0) { src = compABNeg; len = 4; }
    else if (strcasecmp(requested, "A+") == 0)  { src = compAPos; len = 4; }
    else if (strcasecmp(requested, "A-") == 0)  { src = compANeg; len = 2; }
    else if (strcasecmp(requested, "B+") == 0)  { src = compBPos; len = 4; }
    else if (strcasecmp(requested, "B-") == 0)  { src = compBNeg; len = 2; }
    else if (strcasecmp(requested, "O+") == 0)  { src = compOPos; len = 2; }
    else if (strcasecmp(requested, "O-") == 0)  { src = compONeg; len = 1; }

    int count = (len < maxGroups) ? len : maxGroups;
    for (int i = 0; i < count; i++) {
        outGroups[i] = src[i];
    }
    return count;
}

/**
 * Normalizes resource names to match inventory search keys.
 */
static void normalizeKey(const char *input, char *output, size_t maxLen) {
    if (strcasecmp(input, "Blood") == 0 || strcasecmp(input, "Blood Products") == 0 ||
        strcasecmp(input, "A+ Blood") == 0) {
        strncpy(output, "A+", maxLen - 1);
    } else if (strcasecmp(input, "O- Blood") == 0) {
        strncpy(output, "O-", maxLen - 1);
    } else if (strcasecmp(input, "O+ Blood") == 0) {
        strncpy(output, "O+", maxLen - 1);
    } else if (strcasecmp(input, "B+ Blood") == 0) {
        strncpy(output, "B+", maxLen - 1);
    } else if (strcasecmp(input, "B- Blood") == 0) {
        strncpy(output, "B-", maxLen - 1);
    } else if (strcasecmp(input, "A- Blood") == 0) {
        strncpy(output, "A-", maxLen - 1);
    } else if (strcasecmp(input, "AB+ Blood") == 0) {
        strncpy(output, "AB+", maxLen - 1);
    } else if (strcasecmp(input, "AB- Blood") == 0) {
        strncpy(output, "AB-", maxLen - 1);
    } else if (strcasecmp(input, "ICU Bed") == 0 || strcasecmp(input, "ICU Beds") == 0) {
        strncpy(output, "ICU_BEDS", maxLen - 1);
    } else if (strcasecmp(input, "Medical Oxygen") == 0 || strcasecmp(input, "Oxygen") == 0) {
        strncpy(output, "Medical Oxygen 50L", maxLen - 1);
    } else {
        strncpy(output, input, maxLen - 1);
    }
    output[maxLen - 1] = '\0';
}

void resetEngineKeepingGraphAndInventory(void) {
    initQueue();
    initMatching();

    g_resultCount = 0;
    g_processedCount = 0;
    g_successfulCount = 0;
    g_failedCount = 0;
    g_logCount = 0;
    g_engineInitialized = true;
}

/**
 * Initializes (or resets) the entire allocation engine and underlying DSA modules.
 */
void initializeAllocationEngine(void) {
    initQueue();
    populateSampleInventory();
    populateSampleHospitalNetwork();
    initMatching();

    g_resultCount = 0;
    g_processedCount = 0;
    g_successfulCount = 0;
    g_failedCount = 0;
    g_logCount = 0;
    g_engineInitialized = true;

    appendLog("Allocation Engine initialized: Priority Queue, Hash Map, Graph, Dijkstra & Bipartite Matching ready.");
}

/**
 * Updates hospital inventory immediately after allocation.
 * Deducts the allocated quantity from the Hash Map inventory.
 */
bool updateInventory(int hospitalId, const char *resource, int quantity) {
    char norm[64];
    normalizeKey(resource, norm, sizeof(norm));

    bool success = deductHospitalResourceStock(resource, hospitalId, quantity);
    if (!success) {
        success = deductHospitalResourceStock(norm, hospitalId, quantity);
    }

    if (success) {
        int remaining = getHospitalResourceStock(norm, hospitalId);
        appendLog("[Inventory Update] Hospital #%d (%s): Deducted %d unit(s) of '%s'. Remaining stock: %d",
                  hospitalId, resolveHospitalName(hospitalId), quantity, resource, remaining);
    } else {
        appendLog("[Inventory Error] Hospital #%d (%s): Failed to deduct %d unit(s) of '%s'.",
                  hospitalId, resolveHospitalName(hospitalId), quantity, resource);
    }

    return success;
}

/**
 * Allocates a single emergency request through the coordinated algorithm pipeline.
 */
AllocationResult allocateRequest(PatientRequest req) {
    if (!g_engineInitialized) {
        initializeAllocationEngine();
    }

    AllocationResult res;
    memset(&res, 0, sizeof(res));

    res.requestId = req.requestId;
    res.hospitalId = 0;
    res.quantity = req.quantity > 0 ? req.quantity : 1;
    strncpy(res.patientName, req.patientName, sizeof(res.patientName) - 1);
    strncpy(res.allocatedResource, req.resourceType, sizeof(res.allocatedResource) - 1);
    strncpy(res.matchedResource, req.resourceType, sizeof(res.matchedResource) - 1);
    strncpy(res.priority, priorityToString(req.priority), sizeof(res.priority) - 1);
    getCurrentTimestamp(res.timestamp, sizeof(res.timestamp));

    appendLog("[Triage Process] Processing Request #%d for '%s' (Resource: '%s', Priority: %s, Qty: %d)",
              req.requestId, req.patientName, req.resourceType, res.priority, res.quantity);

    // =========================================================================
    // STEP 1: Search available resources using Hash Map (with Blood Compatibility)
    // =========================================================================
    char normKey[64];
    if (strlen(req.bloodGroup) > 0 && isBloodGroupKey(req.bloodGroup)) {
        strncpy(normKey, req.bloodGroup, sizeof(normKey) - 1);
        normKey[sizeof(normKey) - 1] = '\0';
    } else {
        normalizeKey(req.resourceType, normKey, sizeof(normKey));
    }

    const char *searchKeys[8];
    int numSearchKeys = 0;
    if (isBloodGroupKey(normKey) && req.allowCompatible) {
        numSearchKeys = getCompatibleBloodGroups(normKey, searchKeys, 8);
    } else {
        searchKeys[0] = normKey;
        numSearchKeys = 1;
    }

    typedef struct {
        int hospitalId;
        char matchedKey[64];
        int stock;
        int capacity;
        bool isExact;
    } CandidateOption;

    CandidateOption candidates[MAX_HOSPITALS];
    int eligibleCount = 0;

    for (int k = 0; k < numSearchKeys; k++) {
        const char *keyToTry = searchKeys[k];
        int foundIds[MAX_HOSPITALS];
        int foundCount = getHospitalsWithResource(keyToTry, foundIds, MAX_HOSPITALS);

        for (int i = 0; i < foundCount; i++) {
            int hId = foundIds[i];
            int stock = getHospitalResourceStock(keyToTry, hId);
            if (stock < res.quantity) continue;

            bool alreadyListed = false;
            for (int c = 0; c < eligibleCount; c++) {
                if (candidates[c].hospitalId == hId) {
                    alreadyListed = true;
                    break;
                }
            }
            if (alreadyListed) continue;

            int cap = getHospitalResourceCapacity(keyToTry, hId);
            if (cap <= 0) cap = stock;

            candidates[eligibleCount].hospitalId = hId;
            strncpy(candidates[eligibleCount].matchedKey, keyToTry, sizeof(candidates[eligibleCount].matchedKey) - 1);
            candidates[eligibleCount].matchedKey[sizeof(candidates[eligibleCount].matchedKey) - 1] = '\0';
            candidates[eligibleCount].stock = stock;
            candidates[eligibleCount].capacity = cap;
            candidates[eligibleCount].isExact = (k == 0);
            eligibleCount++;
            if (eligibleCount >= MAX_HOSPITALS) break;
        }
        if (eligibleCount >= MAX_HOSPITALS) break;
    }

    appendLog("[Hash Map Search] Resource '%s' found at %d facility(ies) with sufficient stock (>= %d units).",
              normKey, eligibleCount, res.quantity);

    // Handle out-of-stock case: Hold in queue (Slide 12: "Stock >= quantity? No -> Next facility or wait in queue")
    if (eligibleCount == 0) {
        strncpy(res.assignedHospital, "None", sizeof(res.assignedHospital) - 1);
        res.distance = 0;
        res.travelTime = 0;
        res.stockRatio = 0.0;
        res.cost = 0.0;
        strncpy(res.allocationStatus, "Queued", sizeof(res.allocationStatus) - 1);
        snprintf(res.reason, sizeof(res.reason),
                 "Insufficient stock across network for %s (%d units); held in priority queue.",
                 normKey, res.quantity);
        g_failedCount++;

        appendLog("[Out of Stock -> Queued] No eligible hospital has '%s' (>= %d) for patient '%s'.",
                  normKey, res.quantity, req.patientName);
        return res;
    }

    // =========================================================================
    // STEP 2: Compute shortest travel times & distances using Dijkstra
    // =========================================================================
    int originNode = resolvePatientOrigin(&req);
    Graph *graph = getGraph();
    dijkstra(graph, originNode);

    // =========================================================================
    // STEP 3: Build Weighted Bipartite Graph (Cost = alpha * travelTime + beta * (1 - stockRatio))
    // =========================================================================
    initMatching();
    addPatient(req.requestId, req.patientName, req.resourceType, req.priority, res.quantity);

    for (int i = 0; i < eligibleCount; i++) {
        int hId = candidates[i].hospitalId;
        int distKm = getShortestDistance(hId);
        int tTime = getShortestTravelTime(hId);
        if (distKm >= INF) distKm = 999;
        if (tTime >= INF) tTime = 999;

        double stockRatio = (double)candidates[i].stock / (double)candidates[i].capacity;
        if (stockRatio > 1.0) stockRatio = 1.0;
        if (stockRatio < 0.0) stockRatio = 0.0;

        double compatPenalty = candidates[i].isExact ? 0.0 : 2.5;
        double cost = (g_alpha * (double)tTime) + (g_beta * (1.0 - stockRatio)) + compatPenalty;

        addHospital(hId, resolveHospitalName(hId), candidates[i].matchedKey, candidates[i].stock);
        addWeightedEdge(req.requestId, hId, cost, tTime, distKm, stockRatio, candidates[i].matchedKey);
    }

    // =========================================================================
    // STEP 4: Compute Min-Cost Bipartite Matching
    // =========================================================================
    int matchedCount = minCostBipartiteMatching();

    if (matchedCount > 0) {
        AllocationMatch matchPairs[1];
        getMatches(matchPairs, 1);

        int matchedHospitalId = matchPairs[0].hospitalId;
        res.hospitalId = matchedHospitalId;
        strncpy(res.assignedHospital, matchPairs[0].hospitalName, sizeof(res.assignedHospital) - 1);
        strncpy(res.matchedResource, matchPairs[0].resourceName, sizeof(res.matchedResource) - 1);
        res.distance = matchPairs[0].distance;
        res.travelTime = matchPairs[0].travelTime;
        res.stockRatio = matchPairs[0].stockRatio;
        res.cost = matchPairs[0].cost;
        strncpy(res.allocationStatus, "Allocated", sizeof(res.allocationStatus) - 1);
        snprintf(res.reason, sizeof(res.reason),
                 "Min-cost match (cost=%.2f, travel=%d mins, stockRatio=%.0f%%, matched=%s).",
                 res.cost, res.travelTime, res.stockRatio * 100.0, res.matchedResource);
        g_successfulCount++;

        appendLog("[Min-Cost Bipartite Match] '%s' -> '%s' (Time: %d mins, Dist: %d km, StockRatio: %.2f, Cost: %.2f, Resource: %s).",
                  req.patientName, res.assignedHospital, res.travelTime, res.distance, res.stockRatio, res.cost, res.matchedResource);

        // =====================================================================
        // STEP 5: Update hospital inventory immediately after allocation
        // =====================================================================
        updateInventory(matchedHospitalId, res.matchedResource, res.quantity);
    } else {
        strncpy(res.assignedHospital, "None", sizeof(res.assignedHospital) - 1);
        res.distance = 0;
        res.travelTime = 0;
        res.stockRatio = 0.0;
        res.cost = 0.0;
        strncpy(res.allocationStatus, "Queued", sizeof(res.allocationStatus) - 1);
        snprintf(res.reason, sizeof(res.reason), "No augmenting path available; queued for retry.");
        g_failedCount++;
    }

    return res;
}

/**
 * Orchestrates the full emergency allocation workflow for a batch of requests.
 */
void processRequests(const PatientRequest requests[], int count) {
    if (!g_engineInitialized) {
        initializeAllocationEngine();
    } else {
        resetEngineKeepingGraphAndInventory();
    }

    appendLog("====================================================================");
    appendLog("STARTING EMERGENCY ALLOCATION BATCH: %d REQUEST(S)", count);
    appendLog("====================================================================");

    // Step 1 & 2: Insert every incoming request into the Priority Queue
    for (int i = 0; i < count; i++) {
        enqueue(requests[i]);
    }

    appendLog("[Priority Queue] Enqueued %d emergency requests into Max Heap.", count);

    // Step 3: While the queue is not empty, process in descending priority order
    while (!isEmpty()) {
        PatientRequest req = dequeue();
        g_processedCount++;

        AllocationResult result = allocateRequest(req);

        if (g_resultCount < MAX_ALLOCATION_RESULTS) {
            g_results[g_resultCount++] = result;
        }
    }

    appendLog("====================================================================");
    appendLog("BATCH COMPLETE: Processed: %d | Successful: %d | Failed: %d",
              g_processedCount, g_successfulCount, g_failedCount);
    appendLog("====================================================================");

    printAllocationLog();
}

/**
 * Generates a formatted text summary report.
 */
void generateAllocationReport(char *outputBuffer, size_t maxLen) {
    char report[4096];
    int offset = 0;

    offset += snprintf(report + offset, sizeof(report) - offset,
                       "\n==================== MedAlloc Allocation Report ====================\n"
                       "Processed Requests:     %d\n"
                       "Successful Allocations: %d\n"
                       "Failed Allocations:     %d\n"
                       "--------------------------------------------------------------------\n"
                       "%-4s | %-16s | %-10s | %-16s | %-22s | %-8s | %-10s\n"
                       "--------------------------------------------------------------------\n",
                       g_processedCount, g_successfulCount, g_failedCount,
                       "ID", "Patient", "Priority", "Resource", "Assigned Hospital", "Dist(km)", "Status");

    for (int i = 0; i < g_resultCount; i++) {
        offset += snprintf(report + offset, sizeof(report) - offset,
                           "#%-3d | %-16s | %-10s | %-16s | %-22s | %-8d | %-10s\n",
                           g_results[i].requestId,
                           g_results[i].patientName,
                           g_results[i].priority,
                           g_results[i].allocatedResource,
                           g_results[i].assignedHospital,
                           g_results[i].distance,
                           g_results[i].allocationStatus);
        if ((size_t)offset >= sizeof(report) - 128) break;
    }

    offset += snprintf(report + offset, sizeof(report) - offset,
                       "====================================================================\n\n");

    if (outputBuffer && maxLen > 0) {
        strncpy(outputBuffer, report, maxLen - 1);
        outputBuffer[maxLen - 1] = '\0';
    } else {
        fprintf(stderr, "%s", report);
        fflush(stderr);
    }
}

/**
 * Prints the step-by-step decision log to stderr.
 */
void printAllocationLog(void) {
    fprintf(stderr, "\n==================== Step-by-Step Decision Log ====================\n");
    for (int i = 0; i < g_logCount; i++) {
        fprintf(stderr, "%s\n", g_logs[i]);
    }
    fprintf(stderr, "===================================================================\n\n");
    fflush(stderr);
}

/* Query & Accessor APIs */

int getProcessedRequestCount(void) {
    return g_processedCount;
}

int getSuccessfulAllocationCount(void) {
    return g_successfulCount;
}

int getFailedAllocationCount(void) {
    return g_failedCount;
}

const AllocationResult *getAllocationResults(void) {
    return g_results;
}

int getAllocationResultCount(void) {
    return g_resultCount;
}
