import type { Lang } from '../i18n/ui';
import { projectResults } from '../data/projectEvidence.ts';

type LocalizedText = Record<Lang, string>;

export type TopicClusterId =
  | 'ai-agent'
  | 'enterprise-rag'
  | 'ai-platform-governance';

export interface TopicCluster {
  id: TopicClusterId;
  coreSlug: string;
  title: LocalizedText;
  description: LocalizedText;
  childSlugs: readonly string[];
  caseStudy: {
    slug: string;
    title: LocalizedText;
    description: LocalizedText;
  };
}

export const TOPIC_CLUSTERS: readonly TopicCluster[] = [
  {
    id: 'ai-agent',
    coreSlug: '64-ai-agent-guide',
    title: { zh: 'AI Agent 實戰', en: 'AI Agent in Practice' },
    description: {
      zh: '從架構、工具與記憶，到評測、治理與正式環境。',
      en: 'From architecture, tools, and memory to evaluation, governance, and production.',
    },
    childSlugs: [
      '04-building-effective-ai-agents',
      '34-model-context-protocol-mcp',
      '42-agent-development-kit-2-0',
      '43-enterprise-ai-agent-security',
      '09-harness-design-long-running-apps',
      '10-effective-harnesses-for-long-running-agents',
      '11-harness-engineering',
      '13-harness-engineering-reading-map',
      '14-martin-fowler-harness-engineering-review',
      '15-langchain-agent-harness-anatomy',
      '16-mitchell-hashimoto-harness-origin',
      '17-anthropic-parallel-c-compiler-agents',
      '18-phil-schmid-agent-harness-2026',
      '19-parallel-ai-what-is-agent-harness',
      '20-ignorance-ai-harness-playbook',
      '21-humanlayer-skill-issue-harness',
      '29-agent-era-skills-subagents-commands-hooks',
      '36-gitlab-orbit',
      '45-google-colab-cli',
      '49-the-new-sdlc-with-vibe-coding',
      '52-openai-prompting-guidance-gpt-5-6-sol',
      '69-ornith-1-0-self-scaffolding-llm',
      '70-takt-agent-coordination-topology',
      '71-context-engineering-claude-5',
      '72-openai-gpt-5-6-prompting-rules',
      '74-agentescapebench-ood-tool-reasoning',
      '75-robust-rl-small-language-model-agents',
      '91-agent-method-foundation-reading-map',
      '51-doordash-ask-assistant-architecture',
      '56-aws-hoyabit-bedrock-agentcore',
      '60-aws-super8-orra-multi-agent',
    ],
    caseStudy: {
      slug: 'agentic-ai-platform',
      title: { zh: 'Agentic AI Platform 實戰案例', en: 'Agentic AI Platform Case Study' },
      description: {
        zh: `LINE Chatbot 透過 n8n 將任務分派到 ${projectResults.subflows.value} 個子流程。`,
        en: `A LINE chatbot uses n8n to route tasks to ${projectResults.subflows.value} subflows.`,
      },
    },
  },
  {
    id: 'enterprise-rag',
    coreSlug: '65-enterprise-rag-guide',
    title: { zh: 'Enterprise RAG', en: 'Enterprise RAG' },
    description: {
      zh: '從檢索、重排與上下文組裝，到評估、權限治理與營運。',
      en: 'From retrieval, reranking, and context assembly to evaluation, access control, and operations.',
    },
    childSlugs: [
      '07-agentic-rag',
      '23-pixelrag',
      '24-open-knowledge-format',
      '80-open-knowledge-format-v02-upgrade',
      '35-graph-rag-llm',
      '63-langchain-openwiki',
      '92-rag-method-foundation-reading-map',
    ],
    caseStudy: {
      slug: 'agentic-rag',
      title: { zh: 'Agentic RAG 企業知識助理案例', en: 'Agentic RAG Enterprise Knowledge Assistant' },
      description: {
        zh: `作者以固定 100 題測得加權準確率 ${projectResults.accuracy.value}。後續另測 rule-first 平均延遲 ${projectResults.latency.value}。`,
        en: `The author measured ${projectResults.accuracy.value} weighted accuracy on 100 fixed queries. A separate rule-first run averaged ${projectResults.latency.value}.`,
      },
    },
  },
  {
    id: 'ai-platform-governance',
    coreSlug: '39-enterprise-agentic-ai-governance',
    title: {
      zh: 'AI Platform 與治理',
      en: 'AI Platform & Governance',
    },
    description: {
      zh: '從平台邊界、多租戶隔離與治理控制，到能持續營運的企業級 Agent 基礎設施。',
      en: 'From platform boundaries, multitenancy, and governance controls to operable enterprise agent infrastructure.',
    },
    childSlugs: [
      '38-financial-genai-platform-engineering',
      '44-data-agent-kit',
      '53-decompose-with-care-banking-modernization',
      '54-eks-multitenant-ai-agent-sandbox-bitoclaw',
      '58-ecloudvalley-omifin-maiah-governance',
      '68-gemini-enterprise-agent-platform',
      '73-openai-presence-enterprise-agent-platform',
    ],
    caseStudy: {
      slug: 'agentic-ai-platform',
      title: {
        zh: 'Agentic AI Platform 實作案例',
        en: 'Agentic AI Platform Case Study',
      },
      description: {
        zh: `以一條主流程協調 ${projectResults.subflows.value} 條子流程，串接知識、工具與營運治理。`,
        en: `One main flow coordinating ${projectResults.subflows.value} subflows across knowledge, tools, and operational governance.`,
      },
    },
  },
] as const;

export function getTopicClusterForSlug(slug: string): TopicCluster | undefined {
  return TOPIC_CLUSTERS.find(
    (cluster) => cluster.coreSlug === slug || cluster.childSlugs.includes(slug),
  );
}

export function getTopicClusterById(id: string | undefined): TopicCluster | undefined {
  return TOPIC_CLUSTERS.find((cluster) => cluster.id === id);
}
