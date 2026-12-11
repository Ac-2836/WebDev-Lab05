import { useEffect } from 'react';
import { fetchBanTimeline, fetchTelemetry } from '../api/reels.js';
import { useAppDispatch } from '../context/AppProvider.jsx';
import { createCopilotTools } from './webmcp-registry.js';

// Registers the HW 2 copilot toolkit; a no-op where WebMCP is unavailable.
export function useCopilotTools() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!('modelContext' in navigator)) return undefined;
    const { modelContext } = navigator;
    const tools = createCopilotTools({
      dispatch,
      api: { fetchTelemetry, fetchBanTimeline },
    });
    tools.forEach((tool) => modelContext.registerTool(tool));
    return () => {
      tools.forEach((tool) => modelContext.unregisterTool(tool.name));
    };
  }, [dispatch]);
}
