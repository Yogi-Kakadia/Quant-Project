import { useEffect, useRef, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { createWebSocket } from '../api/client';
import { initRun, updateGeneration, completeRun, failRun, cancelRun } from '../store/simulationSlice';

export function useSimulationWebSocket(runId, { onComplete, onError } = {}) {
  const dispatch = useDispatch();
  const wsRef = useRef(null);
  const reconnectRef = useRef(0);

  const connect = useCallback(() => {
    if (!runId) return;
    const ws = createWebSocket(runId);
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectRef.current = 0;
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      switch (data.type) {
        case 'started':
          dispatch(initRun({
            runId,
            algorithm: data.algorithm,
            problem: data.problem,
            maxGen: data.max_gen,
          }));
          break;

        case 'status':
          // Reconnected mid-run
          if (data.status === 'running') {
            dispatch(initRun({
              runId,
              algorithm: data.algorithm,
              problem: data.problem,
              maxGen: data.max_gen,
            }));
          }
          break;

        case 'generation':
          dispatch(updateGeneration({
            runId,
            generation: data.generation,
            total: data.total,
            progress: data.progress,
            paretoFront: data.pareto_front,
            metrics: data.metrics,
            pcaInfo: data.pca_info,
          }));
          break;

        case 'completed':
          dispatch(completeRun({ runId, finalMetrics: data.final_metrics }));
          onComplete?.(data);
          break;

        case 'cancelled':
          dispatch(cancelRun(runId));
          break;

        case 'error':
          dispatch(failRun({ runId, error: data.error }));
          onError?.(data.error);
          break;

        default:
          break;
      }
    };

    ws.onclose = (event) => {
      if (event.code !== 1000 && reconnectRef.current < 3) {
        reconnectRef.current++;
        setTimeout(connect, 2000 * reconnectRef.current);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket error:', err);
    };
  }, [runId, dispatch, onComplete, onError]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close(1000, 'component unmounted');
    };
  }, [connect]);

  const send = useCallback((data) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  }, []);

  const cancel = useCallback(() => send({ type: 'cancel' }), [send]);

  return { cancel, send };
}
