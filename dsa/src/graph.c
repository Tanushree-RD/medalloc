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
static EdgeNode* createEdgeNode(int targetId, int distance) {
    EdgeNode *newNode = (EdgeNode *)malloc(sizeof(EdgeNode));
    if (!newNode) {
        fprintf(stderr, "[Graph Error] Memory allocation failed for EdgeNode\n");
        exit(EXIT_FAILURE);
    }
    newNode->targetHospitalId = targetId;
    newNode->distance = distance;
    newNode->next = NULL;
    return newNode;
}

/**
 * Adds an undirected roadway connection between two hospitals.
 * In an adjacency list:
 * - Edge (source -> destination, distance) is prepended to source's list.
 * - Edge (destination -> source, distance) is prepended to destination's list.
 * 
 * This enables bidirectional traversal which Dijkstra will utilize.
 * 
 * @param source Origin hospital ID
 * @param destination Destination hospital ID
 * @param distance Travel distance in kilometers
 */
void addRoad(int source, int destination, int distance) {
    if (!g_graphInitialized) {
        initGraph();
    }

    int srcIndex = findHospitalIndex(source);
    int dstIndex = findHospitalIndex(destination);

    if (srcIndex == -1 || dstIndex == -1) {
        fprintf(stderr, "[Graph Error] Cannot add road: hospital %d or %d not found\n", source, destination);
        return;
    }

    // Add forward edge: source -> destination
    EdgeNode *edge1 = createEdgeNode(destination, distance);
    edge1->next = g_graph.adjList[srcIndex];
    g_graph.adjList[srcIndex] = edge1;

    // Add reverse edge: destination -> source (undirected road)
    EdgeNode *edge2 = createEdgeNode(source, distance);
    edge2->next = g_graph.adjList[dstIndex];
    g_graph.adjList[dstIndex] = edge2;

    g_graph.numEdges++;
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

    // 1. Add the Karnataka facilities (Vertices)
    addHospitalVertex(1, "Bangalore Medical College & Victoria Hospital", 12.9580f, 77.5590f); // Bengaluru hub
    addHospitalVertex(2, "Bowring & Lady Bowring Hospital",            12.9591f, 77.5628f); // Bengaluru
    addHospitalVertex(3, "St. John's Medical College Hospital",        12.9296f, 77.6207f); // Bengaluru
    addHospitalVertex(4, "JSS Medical College Hospital",               12.2963f, 76.6543f); // Mysuru
    addHospitalVertex(5, "Kasturba Medical College Hospital",          12.9140f, 74.8560f); // Mangaluru
    addHospitalVertex(6, "Karnataka Institute of Medical Sciences",    15.3647f, 75.1240f); // Hubballi
    addHospitalVertex(7, "Belagavi Institute of Medical Sciences",     15.8497f, 74.4977f); // Belagavi
    addHospitalVertex(8, "Gulbarga Institute of Medical Sciences",     17.3287f, 76.8346f); // Kalaburagi

    // 2. Add Weighted Roadway Connections (Edges in km)
    addRoad(1, 2, 2);   // Bengaluru hub <-> Bowring (2 km)
    addRoad(1, 3, 6);   // Bengaluru hub <-> St. John's (6 km)
    addRoad(1, 4, 145); // Bengaluru <-> Mysuru via NH-44 (145 km)
    addRoad(1, 5, 350); // Bengaluru <-> Mangaluru via NH-75 (350 km)
    addRoad(1, 6, 495); // Bengaluru <-> Hubballi via NH-48 (495 km)
    addRoad(1, 7, 505); // Bengaluru <-> Belagavi via NH-48 (505 km)
    addRoad(1, 8, 270); // Bengaluru <-> Kalaburagi via NH-44 (270 km)
    addRoad(2, 3, 7);   // Bowring <-> St. John's (7 km)

    addRoad(4, 5, 215); // Mysuru <-> Mangaluru (215 km)
    addRoad(4, 6, 360); // Mysuru <-> Hubballi (360 km)
    addRoad(4, 7, 400); // Mysuru <-> Belagavi (400 km)
    addRoad(4, 8, 300); // Mysuru <-> Kalaburagi (300 km)

    addRoad(5, 6, 230); // Mangaluru <-> Hubballi (230 km)
    addRoad(5, 7, 300); // Mangaluru <-> Belagavi (300 km)

    addRoad(6, 7, 155); // Hubballi <-> Belagavi (155 km)
    addRoad(6, 8, 255); // Hubballi <-> Kalaburagi (255 km)
    addRoad(7, 8, 250); // Belagavi <-> Kalaburagi (250 km)
}
