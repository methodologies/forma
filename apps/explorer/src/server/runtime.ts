import * as NodeFileSystem from '@effect/platform-node/NodeFileSystem';
import * as Layer from 'effect/Layer';
import { workerLayer } from './compute.ts';

// Serve and export each acquire their own reader, sharing it only within
// that command. Tests can supply a different ProjectReader at this edge.
export const runtime = Layer.merge(NodeFileSystem.layer, workerLayer);
