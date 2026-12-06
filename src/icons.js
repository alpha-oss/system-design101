import {
  FiMonitor, FiGlobe, FiMaximize2, FiShuffle, FiCloud, FiClock, FiGitMerge, FiZap, FiCopy,
  FiColumns, FiDisc, FiTriangle, FiInbox, FiRadio, FiServer, FiDatabase,
} from 'react-icons/fi'

// Sidebar / overview icons per concept
export const CONCEPT_ICON = {
  monitor: FiMonitor, globe: FiGlobe, maximize: FiMaximize2, shuffle: FiShuffle, cloud: FiCloud,
  clock: FiClock, merge: FiGitMerge, zap: FiZap, copy: FiCopy, columns: FiColumns, disc: FiDisc,
  triangle: FiTriangle, inbox: FiInbox, radio: FiRadio,
}

// Icon printed on the top face of each 3D block, by component kind
export const KIND_ICON = {
  client: FiMonitor, server: FiServer, db: FiDatabase, cache: FiZap, queue: FiInbox, lb: FiShuffle, edge: FiGlobe,
}
export const KIND_TAG = {
  client: 'Client', server: 'Service', db: 'Database', cache: 'Cache', queue: 'Queue', lb: 'Traffic', edge: 'Edge',
}
