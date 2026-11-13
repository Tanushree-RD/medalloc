#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <ctype.h>
#include "../include/hashmap.h"

/**
 * Global bucket table for the hash map.
 * Each bucket holds the head of a singly linked list (separate chaining).
 */
static HashNode *g_buckets[HASHMAP_TABLE_SIZE];
static bool g_initialized = false;

/**
 * Initializes (or clears) the hash map bucket table.
 * Sets all bucket pointers to NULL.
 * 
 * Time Complexity: O(HASHMAP_TABLE_SIZE)
 */
void initHashMap(void) {
    if (g_initialized) {
        freeHashMap();
    }
    for (int i = 0; i < HASHMAP_TABLE_SIZE; i++) {
        g_buckets[i] = NULL;
    }
    g_initialized = true;
}

/**
 * Hash function implementing Dan Bernstein's djb2 algorithm.
 * Computes a pseudo-random, uniformly distributed bucket index.
 * Case-insensitive hashing ensures keys like "A+" and "a+" map to the same bucket.
 * 
 * Mathematical properties:
 * - Constant multiplier 33 ((hash << 5) + hash) minimizes clustering.
 * - Modulo prime table size (101) provides uniform distribution.
 * 
 * Time Complexity: O(k) where k is the string length of the key.
 * 
 * @param key Null-terminated key string
 * @return Computed bucket index in range [0, HASHMAP_TABLE_SIZE - 1]
 */
unsigned int hash(const char *key) {
    if (!key || *key == '\0') {
        return 0;
    }
    unsigned long hashValue = 5381;
    int c;
    while ((c = (unsigned char)*key++)) {
        hashValue = ((hashValue << 5) + hashValue) + tolower(c);
    }
    return (unsigned int)(hashValue % HASHMAP_TABLE_SIZE);
}

/**
 * Inserts a ResourceEntry into the hash map using separate chaining.
 * If the exact same (key, hospitalId) combination exists, updates it in-place.
 * Otherwise prepends a new HashNode to the bucket chain.
 * 
 * Average Time Complexity: O(1)
 * 
 * @param resource The resource entry to store
 */
void insert(ResourceEntry resource) {
    if (!g_initialized) {
        initHashMap();
    }

    if (strlen(resource.key) == 0) {
        fprintf(stderr, "[HashMap Warning] Attempted to insert entry with empty key\n");
        return;
    }

    unsigned int bucketIndex = hash(resource.key);

    // Check if (key, hospitalId) already exists in the chain; if so, update
    HashNode *current = g_buckets[bucketIndex];
    while (current != NULL) {
        if (strcasecmp(current->key, resource.key) == 0 &&
            current->data.hospitalId == resource.hospitalId) {
            current->data = resource;
            return;
        }
        current = current->next;
    }

    // Allocate new node and prepend to bucket chain (O(1))
    HashNode *newNode = (HashNode *)malloc(sizeof(HashNode));
    if (!newNode) {
        fprintf(stderr, "[HashMap Error] Failed to allocate memory for HashNode\n");
        exit(EXIT_FAILURE);
    }

    strncpy(newNode->key, resource.key, sizeof(newNode->key) - 1);
    newNode->key[sizeof(newNode->key) - 1] = '\0';
    newNode->data = resource;
    newNode->next = g_buckets[bucketIndex];
    g_buckets[bucketIndex] = newNode;
}

/**
 * Searches for a ResourceEntry by key.
 * Returns the first available matching entry.
 * 
 * Average Time Complexity: O(1)
 * 
 * @param key Null-terminated search key
 * @return Pointer to matching ResourceEntry, or NULL if not found
 */
ResourceEntry *search(const char *key) {
    if (!g_initialized || !key || *key == '\0') {
        return NULL;
    }

    unsigned int bucketIndex = hash(key);
    HashNode *current = g_buckets[bucketIndex];

    while (current != NULL) {
        if (strcasecmp(current->key, key) == 0) {
            return &(current->data);
        }
        current = current->next;
    }

    return NULL;
}

/**
 * Searches all hospital entries matching resourceKey and populates outHospitalIds
 * with all distinct hospital IDs having available stock (> 0).
 * 
 * @param resourceKey Key to search (e.g. "A+", "Ventilator", "Paracetamol", "ICU_BEDS")
 * @param outHospitalIds Array to receive matched hospital IDs
 * @param maxResults Maximum elements in outHospitalIds
 * @return Count of distinct hospitals found
 */
int getHospitalsWithResource(const char *resourceKey, int outHospitalIds[], int maxResults) {
    if (!g_initialized || !resourceKey || *resourceKey == '\0' || maxResults <= 0) {
        return 0;
    }

    int foundCount = 0;
    unsigned int bucketIndex = hash(resourceKey);
    HashNode *current = g_buckets[bucketIndex];

    while (current != NULL && foundCount < maxResults) {
        if (strcasecmp(current->key, resourceKey) == 0) {
            int hId = current->data.hospitalId;
            bool alreadyAdded = false;
            for (int i = 0; i < foundCount; i++) {
                if (outHospitalIds[i] == hId) {
                    alreadyAdded = true;
                    break;
                }
            }
            if (!alreadyAdded) {
                outHospitalIds[foundCount++] = hId;
            }
        }
        current = current->next;
    }

    return foundCount;
}

/**
 * Searches for a specific hospital's resource entry by key.
 */
ResourceEntry *searchHospitalResource(const char *key, int hospitalId) {
    if (!g_initialized || !key || *key == '\0') {
        return NULL;
    }

    unsigned int bucketIndex = hash(key);
    HashNode *current = g_buckets[bucketIndex];

    while (current != NULL) {
        if (strcasecmp(current->key, key) == 0 && current->data.hospitalId == hospitalId) {
            return &(current->data);
        }
        current = current->next;
    }

    return NULL;
}

/**
 * Returns currently available stock units for a resource at a given hospital.
 */
int getHospitalResourceStock(const char *key, int hospitalId) {
    ResourceEntry *entry = searchHospitalResource(key, hospitalId);
    if (!entry) {
        if (strcasecmp(key, "A+ Blood") == 0 || strcasecmp(key, "Blood") == 0) {
            entry = searchHospitalResource("A+", hospitalId);
        } else if (strcasecmp(key, "ICU Bed") == 0 || strcasecmp(key, "ICU Beds") == 0) {
            entry = searchHospitalResource("ICU_BEDS", hospitalId);
        }
    }
    if (!entry) return 0;

    if (entry->bloodUnits > 0) return entry->bloodUnits;
    if (entry->medicineStock > 0) return entry->medicineStock;
    if (entry->availableBeds > 0) return entry->availableBeds;
    return 0;
}

/**
 * Decrements the stock quantity for a resource at a hospital.
 */
bool deductHospitalResourceStock(const char *key, int hospitalId, int quantity) {
    ResourceEntry *entry = searchHospitalResource(key, hospitalId);
    if (!entry) {
        if (strcasecmp(key, "A+ Blood") == 0 || strcasecmp(key, "Blood") == 0) {
            entry = searchHospitalResource("A+", hospitalId);
        } else if (strcasecmp(key, "ICU Bed") == 0 || strcasecmp(key, "ICU Beds") == 0) {
            entry = searchHospitalResource("ICU_BEDS", hospitalId);
        }
    }
    if (!entry) return false;

    bool deducted = false;
    if (entry->bloodUnits >= quantity && entry->bloodUnits > 0) {
        entry->bloodUnits -= quantity;
        deducted = true;
    } else if (entry->medicineStock >= quantity && entry->medicineStock > 0) {
        entry->medicineStock -= quantity;
        deducted = true;
    } else if (entry->availableBeds >= quantity && entry->availableBeds > 0) {
        entry->availableBeds -= quantity;
        deducted = true;
    }

    // Also sync alias records if any
    if (deducted) {
        if (strcasecmp(key, "A+") == 0 || strcasecmp(key, "A+ Blood") == 0 || strcasecmp(key, "Blood") == 0) {
            ResourceEntry *a1 = searchHospitalResource("A+", hospitalId);
            ResourceEntry *a2 = searchHospitalResource("Blood", hospitalId);
            ResourceEntry *a3 = searchHospitalResource("A+ Blood", hospitalId);
            if (a1) a1->bloodUnits = entry->bloodUnits;
            if (a2) a2->bloodUnits = entry->bloodUnits;
            if (a3) a3->bloodUnits = entry->bloodUnits;
        } else if (strcasecmp(key, "ICU_BEDS") == 0 || strcasecmp(key, "ICU Bed") == 0 || strcasecmp(key, "ICU Beds") == 0) {
            ResourceEntry *b1 = searchHospitalResource("ICU_BEDS", hospitalId);
            ResourceEntry *b2 = searchHospitalResource("ICU Bed", hospitalId);
            if (b1) b1->availableBeds = entry->availableBeds;
            if (b2) b2->availableBeds = entry->availableBeds;
        } else if (strcasecmp(key, "Oxygen Cylinder") == 0 || strcasecmp(key, "Medical Oxygen 50L") == 0) {
            ResourceEntry *o1 = searchHospitalResource("Oxygen Cylinder", hospitalId);
            ResourceEntry *o2 = searchHospitalResource("Medical Oxygen 50L", hospitalId);
            if (o1) o1->medicineStock = entry->medicineStock;
            if (o2) o2->medicineStock = entry->medicineStock;
        }
    }

    return deducted;
}

/**
 * Removes an entry matching the given key from the hash map.
 * 
 * Average Time Complexity: O(1)
 * 
 * @param key Key of the entry to remove
 */
void removeEntry(const char *key) {
    if (!g_initialized || !key || *key == '\0') {
        return;
    }

    unsigned int bucketIndex = hash(key);
    HashNode *current = g_buckets[bucketIndex];
    HashNode *prev = NULL;

    while (current != NULL) {
        if (strcasecmp(current->key, key) == 0) {
            if (prev == NULL) {
                g_buckets[bucketIndex] = current->next;
            } else {
                prev->next = current->next;
            }
            free(current);
            return;
        }
        prev = current;
        current = current->next;
    }
}

/**
 * Prints the entire hash table structure, non-empty buckets, and linked chains.
 * Outputs to stderr so that JSON communication on stdout remains undisturbed.
 */
void printHashMap(void) {
    fprintf(stderr, "\n==================== Hash Map Inventory (Table Size: %d) ====================\n", HASHMAP_TABLE_SIZE);
    int totalEntries = 0;
    int occupiedBuckets = 0;

    for (int i = 0; i < HASHMAP_TABLE_SIZE; i++) {
        if (g_buckets[i] != NULL) {
            occupiedBuckets++;
            fprintf(stderr, "Bucket [%03d]: ", i);
            HashNode *curr = g_buckets[i];
            int chainLen = 0;
            while (curr != NULL) {
                chainLen++;
                totalEntries++;
                fprintf(stderr, "-> [Key: \"%s\" | #%d %s | Blood: %s (%d) | Med: %s (%d) | Beds: %d] ",
                        curr->key,
                        curr->data.hospitalId,
                        curr->data.hospitalName,
                        curr->data.bloodGroup,
                        curr->data.bloodUnits,
                        curr->data.medicineName,
                        curr->data.medicineStock,
                        curr->data.availableBeds);
                curr = curr->next;
            }
            fprintf(stderr, "(Chain length: %d)\n", chainLen);
        }
    }
    fprintf(stderr, "--------------------------------------------------------------------------------\n");
    fprintf(stderr, "Total Entries: %d | Occupied Buckets: %d | Load Factor: %.2f\n",
            totalEntries, occupiedBuckets, (float)totalEntries / HASHMAP_TABLE_SIZE);
    fprintf(stderr, "================================================================================\n\n");
    fflush(stderr);
}

/**
 * Traverses all buckets and frees all allocated HashNodes.
 */
void freeHashMap(void) {
    if (!g_initialized) {
        return;
    }

    for (int i = 0; i < HASHMAP_TABLE_SIZE; i++) {
        HashNode *curr = g_buckets[i];
        while (curr != NULL) {
            HashNode *temp = curr;
            curr = curr->next;
            free(temp);
        }
        g_buckets[i] = NULL;
    }
    g_initialized = false;
}

/**
 * Inserts a blood group record for a facility.
 */
static void insertBlood(int hospitalId, const char *hospitalName, const char *group, int units) {
    ResourceEntry entry = {0};
    strncpy(entry.key, group, sizeof(entry.key) - 1);
    entry.hospitalId = hospitalId;
    strncpy(entry.hospitalName, hospitalName, sizeof(entry.hospitalName) - 1);
    strncpy(entry.bloodGroup, group, sizeof(entry.bloodGroup) - 1);
    entry.bloodUnits = units;
    insert(entry);
}

/**
 * Inserts an ICU bed availability record for a facility.
 */
static void insertBeds(int hospitalId, const char *hospitalName, int beds) {
    ResourceEntry entry = {0};
    strncpy(entry.key, "ICU_BEDS", sizeof(entry.key) - 1);
    entry.hospitalId = hospitalId;
    strncpy(entry.hospitalName, hospitalName, sizeof(entry.hospitalName) - 1);
    entry.availableBeds = beds;
    insert(entry);

    /* User facing alias for the same bed pool */
    ResourceEntry alias = {0};
    strncpy(alias.key, "ICU Bed", sizeof(alias.key) - 1);
    alias.hospitalId = hospitalId;
    strncpy(alias.hospitalName, hospitalName, sizeof(alias.hospitalName) - 1);
    alias.availableBeds = beds;
    insert(alias);
}

/**
 * Inserts a stocked equipment / medicine record for a facility.
 */
static void insertStock(int hospitalId, const char *hospitalName, const char *key,
                        const char *label, int units) {
    ResourceEntry entry = {0};
    strncpy(entry.key, key, sizeof(entry.key) - 1);
    entry.hospitalId = hospitalId;
    strncpy(entry.hospitalName, hospitalName, sizeof(entry.hospitalName) - 1);
    strncpy(entry.medicineName, label, sizeof(entry.medicineName) - 1);
    entry.medicineStock = units;
    insert(entry);
}

/**
 * Populates the hash map with the baseline inventory of the 8 Karnataka
 * facilities participating in the MedAlloc network.
 */
void populateSampleInventory(void) {
    initHashMap();

    /* 1. Bangalore Medical College & Victoria Hospital (dispatch hub) */
    insertBlood(1, "Bangalore Medical College & Victoria Hospital", "A+", 46);
    insertBlood(1, "Bangalore Medical College & Victoria Hospital", "O-", 18);
    insertBlood(1, "Bangalore Medical College & Victoria Hospital", "AB+", 22);
    insertBeds(1, "Bangalore Medical College & Victoria Hospital", 16);
    insertStock(1, "Bangalore Medical College & Victoria Hospital", "Paracetamol",
                "Paracetamol (500mg IV)", 640);
    insertStock(1, "Bangalore Medical College & Victoria Hospital", "Oxygen Cylinder",
                "Medical Oxygen 50L", 120);
    insertStock(1, "Bangalore Medical College & Victoria Hospital", "Medical Oxygen 50L",
                "Medical Oxygen 50L", 120);
    insertStock(1, "Bangalore Medical College & Victoria Hospital", "Ventilator",
                "Mechanical Ventilator", 42);

    /* 2. Bowring & Lady Bowring Hospital */
    insertBlood(2, "Bowring & Lady Bowring Hospital", "A+", 28);
    insertBlood(2, "Bowring & Lady Bowring Hospital", "O-", 11);
    insertBeds(2, "Bowring & Lady Bowring Hospital", 8);
    insertStock(2, "Bowring & Lady Bowring Hospital", "Paracetamol",
                "Paracetamol (500mg IV)", 420);
    insertStock(2, "Bowring & Lady Bowring Hospital", "Oxygen Cylinder",
                "Medical Oxygen 50L", 75);
    insertStock(2, "Bowring & Lady Bowring Hospital", "Medical Oxygen 50L",
                "Medical Oxygen 50L", 75);
    insertStock(2, "Bowring & Lady Bowring Hospital", "Ventilator",
                "Mechanical Ventilator", 18);

    /* 3. St. John's Medical College Hospital */
    insertBlood(3, "St. John's Medical College Hospital", "A+", 34);
    insertBlood(3, "St. John's Medical College Hospital", "O-", 14);
    insertBlood(3, "St. John's Medical College Hospital", "AB+", 18);
    insertBeds(3, "St. John's Medical College Hospital", 12);
    insertStock(3, "St. John's Medical College Hospital", "Paracetamol",
                "Paracetamol (500mg IV)", 480);
    insertStock(3, "St. John's Medical College Hospital", "Oxygen Cylinder",
                "Medical Oxygen 50L", 90);
    insertStock(3, "St. John's Medical College Hospital", "Medical Oxygen 50L",
                "Medical Oxygen 50L", 90);
    insertStock(3, "St. John's Medical College Hospital", "Ventilator",
                "Mechanical Ventilator", 26);

    /* 4. JSS Medical College Hospital, Mysuru */
    insertBlood(4, "JSS Medical College Hospital", "A+", 30);
    insertBlood(4, "JSS Medical College Hospital", "O-", 12);
    insertBeds(4, "JSS Medical College Hospital", 14);
    insertStock(4, "JSS Medical College Hospital", "Paracetamol",
                "Paracetamol (500mg IV)", 360);
    insertStock(4, "JSS Medical College Hospital", "Oxygen Cylinder",
                "Medical Oxygen 50L", 85);
    insertStock(4, "JSS Medical College Hospital", "Medical Oxygen 50L",
                "Medical Oxygen 50L", 85);
    insertStock(4, "JSS Medical College Hospital", "Ventilator",
                "Mechanical Ventilator", 24);

    /* 5. Kasturba Medical College Hospital, Mangaluru */
    insertBlood(5, "Kasturba Medical College Hospital", "A+", 26);
    insertBlood(5, "Kasturba Medical College Hospital", "O-", 10);
    insertBeds(5, "Kasturba Medical College Hospital", 8);
    insertStock(5, "Kasturba Medical College Hospital", "Paracetamol",
                "Paracetamol (500mg IV)", 300);
    insertStock(5, "Kasturba Medical College Hospital", "Oxygen Cylinder",
                "Medical Oxygen 50L", 60);
    insertStock(5, "Kasturba Medical College Hospital", "Medical Oxygen 50L",
                "Medical Oxygen 50L", 60);
    insertStock(5, "Kasturba Medical College Hospital", "Ventilator",
                "Mechanical Ventilator", 20);

    /* 6. Karnataka Institute of Medical Sciences, Hubballi */
    insertBlood(6, "Karnataka Institute of Medical Sciences", "A+", 24);
    insertBlood(6, "Karnataka Institute of Medical Sciences", "O-", 9);
    insertBeds(6, "Karnataka Institute of Medical Sciences", 6);
    insertStock(6, "Karnataka Institute of Medical Sciences", "Paracetamol",
                "Paracetamol (500mg IV)", 280);
    insertStock(6, "Karnataka Institute of Medical Sciences", "Oxygen Cylinder",
                "Medical Oxygen 50L", 55);
    insertStock(6, "Karnataka Institute of Medical Sciences", "Medical Oxygen 50L",
                "Medical Oxygen 50L", 55);
    insertStock(6, "Karnataka Institute of Medical Sciences", "Ventilator",
                "Mechanical Ventilator", 18);

    /* 7. Belagavi Institute of Medical Sciences */
    insertBlood(7, "Belagavi Institute of Medical Sciences", "A+", 22);
    insertBlood(7, "Belagavi Institute of Medical Sciences", "O-", 8);
    insertBeds(7, "Belagavi Institute of Medical Sciences", 6);
    insertStock(7, "Belagavi Institute of Medical Sciences", "Paracetamol",
                "Paracetamol (500mg IV)", 240);
    insertStock(7, "Belagavi Institute of Medical Sciences", "Oxygen Cylinder",
                "Medical Oxygen 50L", 45);
    insertStock(7, "Belagavi Institute of Medical Sciences", "Medical Oxygen 50L",
                "Medical Oxygen 50L", 45);
    insertStock(7, "Belagavi Institute of Medical Sciences", "Ventilator",
                "Mechanical Ventilator", 15);

    /* 8. Gulbarga Institute of Medical Sciences, Kalaburagi */
    insertBlood(8, "Gulbarga Institute of Medical Sciences", "A+", 20);
    insertBlood(8, "Gulbarga Institute of Medical Sciences", "O-", 6);
    insertBeds(8, "Gulbarga Institute of Medical Sciences", 4);
    insertStock(8, "Gulbarga Institute of Medical Sciences", "Paracetamol",
                "Paracetamol (500mg IV)", 210);
    insertStock(8, "Gulbarga Institute of Medical Sciences", "Oxygen Cylinder",
                "Medical Oxygen 50L", 40);
    insertStock(8, "Gulbarga Institute of Medical Sciences", "Medical Oxygen 50L",
                "Medical Oxygen 50L", 40);
    insertStock(8, "Gulbarga Institute of Medical Sciences", "Ventilator",
                "Mechanical Ventilator", 12);

    /* Direct user-facing aliases for generic blood requests */
    static const int aliasHospitals[] = {1, 2, 3, 4, 5, 6, 7, 8};
    static const int aliasUnits[] = {46, 28, 34, 30, 26, 24, 22, 20};
    static const char *aliasNames[] = {
        "Bangalore Medical College & Victoria Hospital",
        "Bowring & Lady Bowring Hospital",
        "St. John's Medical College Hospital",
        "JSS Medical College Hospital",
        "Kasturba Medical College Hospital",
        "Karnataka Institute of Medical Sciences",
        "Belagavi Institute of Medical Sciences",
        "Gulbarga Institute of Medical Sciences"
    };

    for (int i = 0; i < (int)(sizeof(aliasHospitals) / sizeof(aliasHospitals[0])); i++) {
        ResourceEntry generic = {0};
        strncpy(generic.key, "Blood", sizeof(generic.key) - 1);
        generic.hospitalId = aliasHospitals[i];
        strncpy(generic.hospitalName, aliasNames[i], sizeof(generic.hospitalName) - 1);
        strncpy(generic.bloodGroup, "A+", sizeof(generic.bloodGroup) - 1);
        generic.bloodUnits = aliasUnits[i];
        insert(generic);

        ResourceEntry labelled = {0};
        strncpy(labelled.key, "A+ Blood", sizeof(labelled.key) - 1);
        labelled.hospitalId = aliasHospitals[i];
        strncpy(labelled.hospitalName, aliasNames[i], sizeof(labelled.hospitalName) - 1);
        strncpy(labelled.bloodGroup, "A+", sizeof(labelled.bloodGroup) - 1);
        labelled.bloodUnits = aliasUnits[i];
        insert(labelled);
    }
}
