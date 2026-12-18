#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../include/graph.h"

/**
 * Global Graph instance representing the regional hospital network.
 */
static Graph g_graph;
static bool g_graphInitialized = false;

/**
 * Initializes or resets the hospital network graph.
 * Clears vertex array, resets counts to 0, and sets all adjacency list pointers to NULL.
 * 
 * Time Complexity: O(MAX_HOSPITALS)
 */
void initGraph(void) {
    if (g_graphInitialized) {
        freeGraph();
    }

    g_graph.numNodes = 0;
    g_graph.numEdges = 0;

    for (int i = 0; i < MAX_HOSPITALS; i++) {
        g_graph.hospitals[i].hospitalId = 0;
        g_graph.hospitals[i].hospitalName[0] = '\0';
        g_graph.hospitals[i].latitude = 0.0f;
        g_graph.hospitals[i].longitude = 0.0f;
        g_graph.adjList[i] = NULL;
    }

    g_graphInitialized = true;
}

/**
 * Locates the array index of a hospital by its unique ID.
 * 
 * @param id The hospital ID to find
 * @return Index in g_graph.hospitals array, or -1 if not found
 */
int findHospitalIndex(int id) {
    for (int i = 0; i < g_graph.numNodes; i++) {
        if (g_graph.hospitals[i].hospitalId == id) {
            return i;
        }
    }
    return -1;
}

/**
 * Adds a hospital vertex to the graph.
 * 
 * @param id Unique hospital ID
 * @param name Hospital name
 * @param latitude Geographic coordinate
 * @param longitude Geographic coordinate
 */
void addHospitalVertex(int id, const char *name, float latitude, float longitude) {
    if (!g_graphInitialized) {
        initGraph();
    }

    if (g_graph.numNodes >= MAX_HOSPITALS) {
        fprintf(stderr, "[Graph Error] Maximum hospital capacity (%d) reached\n", MAX_HOSPITALS);
        return;
    }

    int existingIndex = findHospitalIndex(id);
    if (existingIndex != -1) {
        fprintf(stderr, "[Graph Warning] Hospital ID %d already exists. Updating details.\n", id);
        strncpy(g_graph.hospitals[existingIndex].hospitalName, name, sizeof(g_graph.hospitals[existingIndex].hospitalName) - 1);
        g_graph.hospitals[existingIndex].latitude = latitude;
        g_graph.hospitals[existingIndex].longitude = longitude;
        return;
    }

    int index = g_graph.numNodes;
    g_graph.hospitals[index].hospitalId = id;
    strncpy(g_graph.hospitals[index].hospitalName, name, sizeof(g_graph.hospitals[index].hospitalName) - 1);
    g_graph.hospitals[index].hospitalName[sizeof(g_graph.hospitals[index].hospitalName) - 1] = '\0';
    g_graph.hospitals[index].latitude = latitude;
    g_graph.hospitals[index].longitude = longitude;
    g_graph.adjList[index] = NULL;

    g_graph.numNodes++;
}

/**
 * Helper function to create a new directed EdgeNode.
 */
static EdgeNode* createEdgeNode(int targetId, int distance, int travelTime) {
    EdgeNode *newNode = (EdgeNode *)malloc(sizeof(EdgeNode));
    if (!newNode) {
        fprintf(stderr, "[Graph Error] Memory allocation failed for EdgeNode\n");
        exit(EXIT_FAILURE);
    }
    newNode->targetHospitalId = targetId;
    newNode->distance = distance;
    newNode->travelTime = travelTime;
    newNode->next = NULL;
    return newNode;
}

void addRoadWithTime(int source, int destination, int distance, int travelTime) {
    if (!g_graphInitialized) {
        initGraph();
    }

    int srcIndex = findHospitalIndex(source);
    int dstIndex = findHospitalIndex(destination);

    if (srcIndex == -1 || dstIndex == -1) {
        fprintf(stderr, "[Graph Error] Cannot add road: hospital %d or %d not found\n", source, destination);
        return;
    }

    EdgeNode *edge1 = createEdgeNode(destination, distance, travelTime);
    edge1->next = g_graph.adjList[srcIndex];
    g_graph.adjList[srcIndex] = edge1;

    EdgeNode *edge2 = createEdgeNode(source, distance, travelTime);
    edge2->next = g_graph.adjList[dstIndex];
    g_graph.adjList[dstIndex] = edge2;

    g_graph.numEdges++;
}

void addRoad(int source, int destination, int distance) {
    int estimatedMins = (distance <= 0) ? 2 : (int)(distance * 2.2 + 0.5);
    if (estimatedMins < 2) estimatedMins = 2;
    addRoadWithTime(source, destination, distance, estimatedMins);
}

/**
 * Returns a pointer to the global Graph structure.
 * Allows other algorithms (e.g., Dijkstra's shortest path) to traverse vertices and edges.
 * 
 * @return Pointer to global Graph
 */
Graph *getGraph(void) {
    if (!g_graphInitialized) {
        initGraph();
    }
    return &g_graph;
}

/**
 * Prints the hospital network vertices, coordinates, and adjacency list edges.
 * Outputs to stderr so stdout JSON IPC remains undisturbed.
 */
void printGraph(void) {
    fprintf(stderr, "\n==================== Hospital Network Graph (Adjacency List) ====================\n");
    fprintf(stderr, "Total Hospitals (Nodes): %d | Total Road Connections (Edges): %d\n",
            g_graph.numNodes, g_graph.numEdges);
    fprintf(stderr, "---------------------------------------------------------------------------------\n");

    for (int i = 0; i < g_graph.numNodes; i++) {
        HospitalNode h = g_graph.hospitals[i];
        fprintf(stderr, "[Node %d] #%-2d %-24s (Lat: %.4f, Lon: %.4f)\n",
                i + 1, h.hospitalId, h.hospitalName, h.latitude, h.longitude);

        EdgeNode *curr = g_graph.adjList[i];
        if (curr == NULL) {
            fprintf(stderr, "    └── (No outgoing roads)\n");
        } else {
            while (curr != NULL) {
                int targetIndex = findHospitalIndex(curr->targetHospitalId);
                const char *targetName = (targetIndex != -1) ? g_graph.hospitals[targetIndex].hospitalName : "Unknown";
                fprintf(stderr, "    └── Road -> #%-2d %-22s [Distance: %2d km]\n",
                        curr->targetHospitalId, targetName, curr->distance);
                curr = curr->next;
            }
        }
    }
    fprintf(stderr, "=================================================================================\n\n");
    fflush(stderr);
}

/**
 * Frees all allocated EdgeNodes across all adjacency lists.
 */
void freeGraph(void) {
    if (!g_graphInitialized) {
        return;
    }

    for (int i = 0; i < MAX_HOSPITALS; i++) {
        EdgeNode *curr = g_graph.adjList[i];
        while (curr != NULL) {
            EdgeNode *temp = curr;
            curr = curr->next;
            free(temp);
        }
        g_graph.adjList[i] = NULL;
    }

    g_graph.numNodes = 0;
    g_graph.numEdges = 0;
    g_graphInitialized = false;
}

/**
 * Populates the graph with the Karnataka hospital network and realistic roadway
 * distances along the NH-44 / NH-48 / NH-75 corridors.
 * Creates 8 hospital nodes and 17 connecting road edges.
 */
void populateSampleHospitalNetwork(void) {
    initGraph();

    // 1. Add the 7 Mangaluru facilities (Vertices matching client/lib/initialData.ts)
    addHospitalVertex(1, "Indiana Hospital & Heart Institute",      12.8676f, 74.8663f); // Pumpwell
    addHospitalVertex(2, "KMC Hospital (Hampankatta & Attavar)",    12.8729f, 74.8492f); // Hampankatta
    addHospitalVertex(3, "A.J. Hospital & Research Centre",         12.8994f, 74.8439f); // Kuntikana
    addHospitalVertex(4, "Father Muller Hospital",                  12.8658f, 74.8577f); // Kankanady
    addHospitalVertex(5, "Yenepoya Speciality Hospital",            12.8732f, 74.8415f); // Kodailbail
    addHospitalVertex(6, "Justice K.S. Hegde Charitable Hospital",  12.8080f, 74.8860f); // Deralakatte
    addHospitalVertex(7, "Unity Hospital",                          12.8677f, 74.8516f); // Kankanady

    // 2. Add Weighted Roadway Connections (distance in km, travelTime in minutes)
    addRoadWithTime(1, 4, 2, 6);   // Indiana (Pumpwell) <-> Father Muller (Kankanady)
    addRoadWithTime(1, 7, 2, 6);   // Indiana (Pumpwell) <-> Unity (Kankanady)
    addRoadWithTime(1, 3, 4, 10);  // Indiana (Pumpwell) <-> A.J. Hospital (Kuntikana) via NH-66
    addRoadWithTime(1, 6, 9, 20);  // Indiana (Pumpwell) <-> K.S. Hegde (Deralakatte)
    addRoadWithTime(2, 4, 2, 7);   // KMC (Hampankatta) <-> Father Muller (Kankanady)
    addRoadWithTime(2, 5, 3, 8);   // KMC <-> Yenepoya (Kodailbail)
    addRoadWithTime(2, 7, 2, 6);   // KMC <-> Unity (Kankanady)
    addRoadWithTime(2, 3, 4, 11);  // KMC <-> A.J. Hospital (Kuntikana)
    addRoadWithTime(3, 5, 5, 13);  // A.J. Hospital <-> Yenepoya
    addRoadWithTime(4, 7, 1, 3);   // Father Muller <-> Unity (Kankanady corridor)
    addRoadWithTime(4, 5, 2, 6);   // Father Muller <-> Yenepoya
    addRoadWithTime(4, 6, 10, 22); // Father Muller <-> K.S. Hegde (Deralakatte)
    addRoadWithTime(5, 6, 11, 24); // Yenepoya <-> K.S. Hegde
    addRoadWithTime(6, 7, 10, 22); // K.S. Hegde <-> Unity
}
