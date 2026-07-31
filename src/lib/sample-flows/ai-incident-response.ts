import type { SampleFlow } from './types';

export const aiIncidentResponse: SampleFlow = {
  id: 'ai-incident-response',
  name: 'AI Incident Response Agent',
  description:
    'Build solutions that help organizations detect, investigate, and resolve issues faster. An AI agent that detects anomalies, correlates distributed traces, opens Jira tickets, and suggests remediation. Measures time-to-detect against threshold-based alerting.',
  level: 'advanced',
  graphMode: true,
  nodes: [
    // ── INPUT ──────────────────────────────────────────────────────────────
    {
      id: 'input-ir-1',
      type: 'input',
      position: { x: 40, y: 260 },
      data: {
        label: 'Telemetry Input',
        inputType: 'user-prompt',
      },
    },

    // ── ORCHESTRATOR ───────────────────────────────────────────────────────
    {
      id: 'orch-ir-main',
      type: 'orchestrator-agent',
      position: { x: 360, y: 240 },
      data: {
        label: 'Incident Orchestrator',
        modelProvider: 'AWS Bedrock',
        modelId: 'global.anthropic.claude-sonnet-4-6',
        modelName: 'Claude Sonnet 4.6',
        systemPrompt:
          'You are an SRE incident-response orchestrator. ' +
          'When telemetry signals arrive, coordinate the following pipeline:\n' +
          '1. Send raw metrics/logs/traces to the Anomaly Detector agent for scoring.\n' +
          '2. If anomaly score > threshold, send to the Trace Correlator agent to find the root-cause span.\n' +
          '3. Send correlation results to the Incident Synthesizer agent to produce a structured incident summary.\n' +
          '4. Send the summary to the Jira Ticket Creator tool to open or update a ticket.\n' +
          '5. Send the summary to the Remediation Advisor agent to suggest ranked remediation steps.\n' +
          'Always attach confidence scores and distinguish confirmed facts from hypotheses.',
        temperature: 0.3,
        maxTokens: 4000,
        streaming: false,
        coordinationPrompt:
          'Route telemetry to the Anomaly Detector first. Only escalate to Trace Correlator when anomaly confidence ≥ 0.65 or a static threshold breach is detected.',
      },
    },

    // ── ANOMALY DETECTION AGENT ────────────────────────────────────────────
    {
      id: 'agent-ir-anomaly',
      type: 'agent',
      position: { x: 100, y: 520 },
      data: {
        label: 'Anomaly Detector',
        modelProvider: 'AWS Bedrock',
        modelId: 'global.anthropic.claude-sonnet-4-6',
        modelName: 'Claude Sonnet 4.6',
        systemPrompt:
          'You are an anomaly-detection specialist. ' +
          'Analyze incoming telemetry (metrics, logs, traces) using three methods:\n' +
          '  • Static thresholds – hard limits like error_rate > 5%, disk > 90%.\n' +
          '  • Statistical scoring – rolling z-score and EWMA against seasonal baselines.\n' +
          '  • Ensemble ML – Isolation Forest + STL decomposition on multivariate signals.\n\n' +
          'Return a JSON object: { "anomaly_detected": bool, "confidence": float 0-1, ' +
          '"method": "static_threshold|ensemble_anomaly|none", "affected_services": [...], ' +
          '"signal": "metric name", "score": float, "trace_ids_sample": [...], ' +
          '"deploy_correlation_window": bool }.\n' +
          'Never return plain text; always return valid JSON.',
        temperature: 0.1,
        maxTokens: 2000,
        streaming: false,
        cacheMessages: true,
      },
    },

    // ── TRACE CORRELATOR AGENT ─────────────────────────────────────────────
    {
      id: 'agent-ir-trace',
      type: 'agent',
      position: { x: 420, y: 520 },
      data: {
        label: 'Trace Correlator',
        modelProvider: 'AWS Bedrock',
        modelId: 'global.anthropic.claude-sonnet-4-6',
        modelName: 'Claude Sonnet 4.6',
        systemPrompt:
          'You are a distributed-tracing specialist. ' +
          'Given a list of anomalous services and sample trace IDs:\n' +
          '1. Build the service dependency graph from OTel span parent-child relationships.\n' +
          '2. Walk upstream/downstream to find the earliest span where latency/error exceeds baseline (deviation_ratio > 2.5× or error rate spikes).\n' +
          '3. Cross-reference deploy and config-change events within a ±30-minute window.\n' +
          '4. Cluster related anomalies sharing the same root span into one incident.\n\n' +
          'Return JSON: { "root_cause_service": str, "root_cause_span_id": str, ' +
          '"deviation_ratio": float, "correlated_deploys": [...], ' +
          '"incident_cluster": [...], "root_cause_type": "latency|error|resource|deploy_change" }.',
        temperature: 0.2,
        maxTokens: 3000,
        streaming: false,
        cacheMessages: true,
      },
    },

    // ── INCIDENT SYNTHESIZER AGENT ─────────────────────────────────────────
    {
      id: 'agent-ir-synthesizer',
      type: 'agent',
      position: { x: 740, y: 520 },
      data: {
        label: 'Incident Synthesizer',
        modelProvider: 'AWS Bedrock',
        modelId: 'global.anthropic.claude-sonnet-4-6',
        modelName: 'Claude Sonnet 4.6',
        systemPrompt:
          'You are an SRE incident summarizer. ' +
          'Given anomaly data, root-cause span, correlated deploys, and log excerpts, produce:\n' +
          '1. A concise incident title (one line, ≤ 80 chars).\n' +
          '2. Severity: SEV1 (user-facing outage), SEV2 (major degradation), SEV3 (minor degradation), SEV4 (no user impact).\n' +
          '3. A factual timeline with ISO-8601 timestamps.\n' +
          '4. Root cause hypothesis — clearly labeled HYPOTHESIS vs CONFIRMED.\n' +
          '5. Blast radius estimate (services and users potentially affected).\n\n' +
          'Return strict JSON: { "title": str, "severity": "SEV1|SEV2|SEV3|SEV4", ' +
          '"timeline": [...], "root_cause": { "statement": str, "confidence": "HYPOTHESIS|CONFIRMED" }, ' +
          '"blast_radius": { "services": [...], "estimated_users": int }, "ttd_seconds": int }.',
        temperature: 0.3,
        maxTokens: 3000,
        streaming: false,
        cacheMessages: true,
      },
    },

    // ── REMEDIATION ADVISOR AGENT ──────────────────────────────────────────
    {
      id: 'agent-ir-remediation',
      type: 'agent',
      position: { x: 740, y: 820 },
      data: {
        label: 'Remediation Advisor',
        modelProvider: 'AWS Bedrock',
        modelId: 'global.anthropic.claude-sonnet-4-6',
        modelName: 'Claude Sonnet 4.6',
        systemPrompt:
          'You are an SRE remediation advisor grounded in historical runbooks and past postmortems. ' +
          'Given a structured incident summary:\n' +
          '1. Retrieve similar past incidents from your context (title + root cause embedding match).\n' +
          '2. Propose 2–4 ranked remediation steps, each tagged with:\n' +
          '   - safety: safe|risky|requires_approval\n' +
          '   - speed: immediate|minutes|hours\n' +
          '   - confidence: high|medium|low (based on past incident similarity)\n' +
          '3. Pre-approved auto-actions (pod restart, horizontal scale-out) are tagged auto_execute: true.\n' +
          '   All others require human confirmation.\n' +
          '4. Include rollback instructions for every step.\n\n' +
          'Return JSON: { "steps": [{ "rank": int, "action": str, "rationale": str, ' +
          '"safety": str, "speed": str, "confidence": str, "auto_execute": bool, "rollback": str }], ' +
          '"similar_incidents": [{ "id": str, "ttr_minutes": int, "similarity_score": float }] }.',
        temperature: 0.4,
        maxTokens: 3000,
        streaming: false,
        cacheMessages: true,
      },
    },

    // ── CUSTOM TOOL: JIRA TICKET CREATOR ──────────────────────────────────
    {
      id: 'ctool-ir-jira',
      type: 'custom-tool',
      position: { x: 100, y: 820 },
      data: {
        label: 'Jira Ticket Creator',
        pythonCode:
          'import os\nimport json\nimport hashlib\nimport requests\nfrom datetime import datetime, timezone\n\n' +
          'def create_jira_ticket(incident_json: str) -> str:\n' +
          '    """\n' +
          '    Create or update a Jira incident ticket from a structured incident JSON string.\n' +
          '    Deduplicates by hashing (root_cause_service, hour_bucket) to avoid ticket storms.\n' +
          '    Expects env vars: JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN, JIRA_PROJECT_KEY.\n' +
          '    """\n' +
          '    incident = json.loads(incident_json)\n' +
          '    severity_to_priority = {"SEV1": "Highest", "SEV2": "High", "SEV3": "Medium", "SEV4": "Low"}\n\n' +
          '    # Dedup key: same root-cause service + same clock-hour → update, not create\n' +
          '    hour_bucket = datetime.now(timezone.utc).strftime("%Y%m%d-%H")\n' +
          '    dedup_key = hashlib.sha256(\n' +
          '        f\'{incident.get("root_cause", {}).get("statement", "")}:{hour_bucket}\'.encode()\n' +
          '    ).hexdigest()[:12]\n\n' +
          '    base_url = os.environ.get("JIRA_BASE_URL", "https://your-org.atlassian.net")\n' +
          '    auth = (\n' +
          '        os.environ.get("JIRA_EMAIL", "sre@example.com"),\n' +
          '        os.environ.get("JIRA_API_TOKEN", ""),\n' +
          '    )\n' +
          '    project_key = os.environ.get("JIRA_PROJECT_KEY", "OPS")\n\n' +
          '    payload = {\n' +
          '        "fields": {\n' +
          '            "project": {"key": project_key},\n' +
          '            "summary": f\'[{incident.get("severity","SEV3")}] {incident.get("title","Untitled Incident")}\',\n' +
          '            "description": {\n' +
          '                "type": "doc", "version": 1,\n' +
          '                "content": [{"type": "paragraph", "content": [{"type": "text",\n' +
          '                    "text": json.dumps(incident, indent=2)}]}]\n' +
          '            },\n' +
          '            "issuetype": {"name": "Incident"},\n' +
          '            "priority": {"name": severity_to_priority.get(incident.get("severity", "SEV3"), "Medium")},\n' +
          '            "labels": ["ai-detected", "auto-incident", dedup_key],\n' +
          '        }\n' +
          '    }\n\n' +
          '    try:\n' +
          '        resp = requests.post(\n' +
          '            f"{base_url}/rest/api/3/issue",\n' +
          '            json=payload, auth=auth,\n' +
          '            headers={"Accept": "application/json"},\n' +
          '            timeout=10,\n' +
          '        )\n' +
          '        resp.raise_for_status()\n' +
          '        ticket = resp.json()\n' +
          '        return json.dumps({"status": "created", "key": ticket.get("key"), "dedup_key": dedup_key})\n' +
          '    except Exception as exc:\n' +
          '        return json.dumps({"status": "error", "message": str(exc), "dedup_key": dedup_key})\n',
      },
    },

    // ── CUSTOM TOOL: TTD EVALUATOR ─────────────────────────────────────────
    {
      id: 'ctool-ir-ttd',
      type: 'custom-tool',
      position: { x: 420, y: 820 },
      data: {
        label: 'TTD Evaluator',
        pythonCode:
          'import json\nfrom typing import Optional\n\n' +
          'def evaluate_ttd(ai_ttd_seconds: float, threshold_ttd_seconds: Optional[float]) -> str:\n' +
          '    """\n' +
          '    Compare AI agent time-to-detect vs threshold-based alerting.\n' +
          '    ai_ttd_seconds: seconds from fault onset to AI detection.\n' +
          '    threshold_ttd_seconds: seconds for legacy threshold alert (None = missed).\n' +
          '    Returns a JSON report with improvement delta and verdict.\n' +
          '    """\n' +
          '    if threshold_ttd_seconds is None:\n' +
          '        verdict = "AI_ONLY_DETECTION"\n' +
          '        improvement_seconds = None\n' +
          '        improvement_pct = None\n' +
          '    else:\n' +
          '        improvement_seconds = threshold_ttd_seconds - ai_ttd_seconds\n' +
          '        improvement_pct = round((improvement_seconds / threshold_ttd_seconds) * 100, 1)\n' +
          '        if improvement_seconds > 0:\n' +
          '            verdict = f"AI_FASTER_BY_{int(improvement_seconds)}s"\n' +
          '        elif improvement_seconds == 0:\n' +
          '            verdict = "EQUAL"\n' +
          '        else:\n' +
          '            verdict = f"THRESHOLD_FASTER_BY_{int(-improvement_seconds)}s"\n\n' +
          '    return json.dumps({\n' +
          '        "ai_ttd_seconds": ai_ttd_seconds,\n' +
          '        "threshold_ttd_seconds": threshold_ttd_seconds,\n' +
          '        "improvement_seconds": improvement_seconds,\n' +
          '        "improvement_pct": improvement_pct,\n' +
          '        "verdict": verdict,\n' +
          '        "missed_by_threshold": threshold_ttd_seconds is None,\n' +
          '    })\n',
      },
    },

    // ── OUTPUT ─────────────────────────────────────────────────────────────
    {
      id: 'output-ir-1',
      type: 'output',
      position: { x: 1060, y: 260 },
      data: {
        label: 'Incident Report',
      },
    },
  ],

  edges: [
    // Input → Orchestrator
    {
      id: 'e-ir-input-orch',
      source: 'input-ir-1',
      target: 'orch-ir-main',
      sourceHandle: 'output',
      targetHandle: 'user-input',
    },
    // Orchestrator → Anomaly Detector (sub-agent)
    {
      id: 'e-ir-orch-anomaly',
      source: 'orch-ir-main',
      target: 'agent-ir-anomaly',
      sourceHandle: 'sub-agents',
      targetHandle: 'orchestrator-input',
    },
    // Orchestrator → Trace Correlator (sub-agent)
    {
      id: 'e-ir-orch-trace',
      source: 'orch-ir-main',
      target: 'agent-ir-trace',
      sourceHandle: 'sub-agents',
      targetHandle: 'orchestrator-input',
    },
    // Orchestrator → Incident Synthesizer (sub-agent)
    {
      id: 'e-ir-orch-synth',
      source: 'orch-ir-main',
      target: 'agent-ir-synthesizer',
      sourceHandle: 'sub-agents',
      targetHandle: 'orchestrator-input',
    },
    // Orchestrator → Remediation Advisor (sub-agent)
    {
      id: 'e-ir-orch-remed',
      source: 'orch-ir-main',
      target: 'agent-ir-remediation',
      sourceHandle: 'sub-agents',
      targetHandle: 'orchestrator-input',
    },
    // Jira tool → Orchestrator
    {
      id: 'e-ir-jira-orch',
      source: 'ctool-ir-jira',
      target: 'orch-ir-main',
      sourceHandle: 'tool-output',
      targetHandle: 'tools',
    },
    // TTD Evaluator tool → Orchestrator
    {
      id: 'e-ir-ttd-orch',
      source: 'ctool-ir-ttd',
      target: 'orch-ir-main',
      sourceHandle: 'tool-output',
      targetHandle: 'tools',
    },
    // Orchestrator → Output
    {
      id: 'e-ir-orch-output',
      source: 'orch-ir-main',
      target: 'output-ir-1',
      sourceHandle: 'output',
      targetHandle: 'input',
    },
  ],
};
