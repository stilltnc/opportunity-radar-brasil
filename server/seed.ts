import { db } from "./storage.js";
import { sources, opportunities, evidences, competitors, scoreWeights } from "@shared/schema";
import { eq } from "drizzle-orm";
import { DEFAULT_WEIGHTS, calculateScore, calculateBrazilFit, getRecommendation } from "./scoring.js";

export function seed() {
  // Check if already seeded
  const existing = db.select().from(opportunities).all();
  if (existing.length > 0) return;

  // ─── Score Weights ───
  const weightLabels: Record<string, { label: string; description: string }> = {
    painIntensity: { label: "Intensidade da Dor", description: "Quão forte é a dor sentida pelo público-alvo" },
    painFrequency: { label: "Frequência", description: "Com que frequência o problema aparece" },
    urgency: { label: "Urgência", description: "Quão urgente é resolver o problema" },
    willingnessToPay: { label: "Disposição a Pagar", description: "Sinais de que o público pagaria por uma solução" },
    distributionEase: { label: "Facilidade de Distribuição", description: "Quão fácil é alcançar os primeiros clientes" },
    icpClarity: { label: "Clareza do ICP", description: "Quão bem definido é o perfil do cliente ideal" },
    mvpSimplicity: { label: "Simplicidade do MVP", description: "Quão simples é construir um MVP funcional" },
    implementationRisk: { label: "Risco de Implementação", description: "Riscos técnicos ou operacionais (invertido: 10 = baixo risco)" },
    competitiveSaturation: { label: "Saturação Competitiva", description: "Nível de competição (invertido: 10 = pouca competição)" },
    brazilFit: { label: "Aderência Brasil", description: "Compatibilidade com o mercado brasileiro" },
  };

  for (const [dim, w] of Object.entries(DEFAULT_WEIGHTS)) {
    db.insert(scoreWeights).values({
      dimension: dim,
      weight: w,
      label: weightLabels[dim]?.label || dim,
      description: weightLabels[dim]?.description || "",
    }).run();
  }

  // ─── Sources ───
  const sourceData = [
    { name: "Reddit", type: "reddit", status: "active", description: "r/SaaS, r/startups, r/smallbusiness, r/Brasil, r/brdev", signalCount: 847, lastFetchedAt: "2026-03-30T12:00:00Z" },
    { name: "Product Hunt", type: "producthunt", status: "active", description: "Lançamentos diários e discussões", signalCount: 312, lastFetchedAt: "2026-03-30T10:00:00Z" },
    { name: "X/Twitter", type: "twitter", status: "inactive", description: "Buscas por dores e reclamações (requer API key)", signalCount: 0, lastFetchedAt: null },
    { name: "G2 Reviews", type: "g2", status: "active", description: "Reviews negativas e feature requests", signalCount: 156, lastFetchedAt: "2026-03-29T18:00:00Z" },
    { name: "Reclame Aqui", type: "reclameaqui", status: "active", description: "Reclamações de serviços digitais no Brasil", signalCount: 234, lastFetchedAt: "2026-03-30T08:00:00Z" },
    { name: "YouTube Comments", type: "youtube", status: "inactive", description: "Comentários em vídeos de tutoriais e reviews (requer API key)", signalCount: 0, lastFetchedAt: null },
    { name: "App Store Reviews", type: "appstore", status: "active", description: "Reviews de apps concorrentes", signalCount: 189, lastFetchedAt: "2026-03-29T22:00:00Z" },
    { name: "Indie Hackers", type: "indiehackers", status: "active", description: "Comunidade de founders independentes", signalCount: 98, lastFetchedAt: "2026-03-30T06:00:00Z" },
    { name: "Y Combinator RFS", type: "yc_rfs", status: "active", description: "Request for Startups e tendências", signalCount: 45, lastFetchedAt: "2026-03-28T12:00:00Z" },
    { name: "Manual / Pesquisa", type: "manual", status: "active", description: "Oportunidades adicionadas manualmente", signalCount: 23, lastFetchedAt: "2026-03-30T14:00:00Z" },
  ];

  for (const s of sourceData) {
    db.insert(sources).values(s).run();
  }

  // ─── Opportunities ───
  const now = new Date().toISOString();
  const opps = [
    {
      title: "Gerador de Contratos para Freelancers BR",
      slug: "gerador-contratos-freelancers-br",
      category: "Jurídico",
      corePain: "Freelancers brasileiros perdem tempo e dinheiro com contratos mal feitos ou copiados da internet, sem validade jurídica adequada",
      icp: "Freelancers e prestadores de serviço PJ no Brasil (designers, devs, consultores) com faturamento R$3k-30k/mês",
      painFrequency: 8, painIntensity: 7, urgency: 6, willingnessToPay: 7,
      distributionEase: 8, icpClarity: 9, mvpSimplicity: 8, implementationRisk: 8,
      competitiveSaturation: 7, brazilFit: 9, signalCount: 67,
      brazilPixNeed: 9, brazilWhatsappFit: 7, brazilPaymentLocal: 9,
      brazilSmbBehavior: 9, brazilLanguageFit: 10, brazilCulturalFit: 9,
      brazilRegulatory: 8, brazilTicketFit: 9, brazilAcquisition: 8,
      mvp7days: "Landing page + 5 templates de contrato editáveis (prestação de serviço, NDA, proposta comercial) com campos dinâmicos + export PDF",
      mvp30days: "App completo com geração por IA, assinatura digital via gov.br, histórico, e lembretes de renovação",
      differentiationAngle: "100% adaptado à legislação brasileira (CLT, MEI, PJ), com templates em PT-BR e integração PIX para pagamento",
      initialChannel: "SEO (\"modelo de contrato freelancer\") + comunidades de devs/designers BR + YouTube",
      suggestedPricing: "Freemium: 3 contratos/mês grátis. Pro: R$29/mês. Business: R$79/mês",
      mainRisk: "Baixa retenção se não houver recorrência clara além da geração pontual",
    },
    {
      title: "Dashboard de Métricas para Micro-SaaS",
      slug: "dashboard-metricas-micro-saas",
      category: "Financeiro",
      corePain: "Founders de micro-SaaS gastam horas por semana compilando métricas de MRR, churn e LTV manualmente em planilhas",
      icp: "Founders solo ou pequenos times de SaaS com MRR entre US$100 e US$10k",
      painFrequency: 9, painIntensity: 7, urgency: 5, willingnessToPay: 8,
      distributionEase: 7, icpClarity: 9, mvpSimplicity: 6, implementationRisk: 7,
      competitiveSaturation: 4, brazilFit: 6, signalCount: 89,
      brazilPixNeed: 5, brazilWhatsappFit: 3, brazilPaymentLocal: 6,
      brazilSmbBehavior: 6, brazilLanguageFit: 5, brazilCulturalFit: 6,
      brazilRegulatory: 7, brazilTicketFit: 6, brazilAcquisition: 6,
      mvp7days: "Integração com Stripe via API + dashboard mostrando MRR, churn rate e crescimento mensal em gráficos simples",
      mvp30days: "Multi-gateway (Stripe + Hotmart + Kiwify), comparativos mensais, alertas de churn, export CSV",
      differentiationAngle: "Foco em micro-SaaS (ticket baixo), suporte a gateways BR (Hotmart, Kiwify, Asaas), preço acessível",
      initialChannel: "Indie Hackers + Twitter/X + comunidades de SaaS founders + ProductHunt launch",
      suggestedPricing: "Free até $1k MRR. Starter: $9/mês. Pro: $29/mês",
      mainRisk: "Baremetrics e ProfitWell são fortes; diferenciação precisa ser clara",
    },
    {
      title: "Automação de Propostas Comerciais por WhatsApp",
      slug: "automacao-propostas-whatsapp",
      category: "Vendas",
      corePain: "PMEs brasileiras criam propostas comerciais manualmente no Word/Canva e enviam por WhatsApp sem tracking, sem follow-up automático",
      icp: "Pequenas empresas de serviço (agências, consultorias, reformas) com 2-20 funcionários",
      painFrequency: 9, painIntensity: 8, urgency: 7, willingnessToPay: 7,
      distributionEase: 7, icpClarity: 8, mvpSimplicity: 6, implementationRisk: 7,
      competitiveSaturation: 5, brazilFit: 10, signalCount: 134,
      brazilPixNeed: 10, brazilWhatsappFit: 10, brazilPaymentLocal: 10,
      brazilSmbBehavior: 10, brazilLanguageFit: 10, brazilCulturalFit: 10,
      brazilRegulatory: 7, brazilTicketFit: 9, brazilAcquisition: 9,
      mvp7days: "Template de proposta editável + link compartilhável + notificação quando o cliente abre + botão de aceite",
      mvp30days: "Editor drag-and-drop, integração WhatsApp Business API, follow-up automático, PIX integrado ao aceite",
      differentiationAngle: "WhatsApp-first, PIX nativo, templates visuais prontos para PMEs brasileiras",
      initialChannel: "Grupos de WhatsApp de empreendedores + Instagram Ads + parcerias com contadores",
      suggestedPricing: "Free: 5 propostas/mês. Pro: R$49/mês. Business: R$99/mês",
      mainRisk: "Dependência da API do WhatsApp Business e suas restrições",
    },
    {
      title: "CRM Simples para Profissionais Autônomos",
      slug: "crm-simples-autonomos",
      category: "Vendas",
      corePain: "Profissionais autônomos (dentistas, advogados, personal trainers) gerenciam clientes em cadernos, WhatsApp e planilhas, perdendo follow-ups e faturamento",
      icp: "Profissionais liberais e autônomos brasileiros com 20-200 clientes ativos",
      painFrequency: 9, painIntensity: 7, urgency: 6, willingnessToPay: 6,
      distributionEase: 6, icpClarity: 7, mvpSimplicity: 7, implementationRisk: 8,
      competitiveSaturation: 4, brazilFit: 9, signalCount: 112,
      brazilPixNeed: 9, brazilWhatsappFit: 10, brazilPaymentLocal: 9,
      brazilSmbBehavior: 9, brazilLanguageFit: 10, brazilCulturalFit: 9,
      brazilRegulatory: 7, brazilTicketFit: 8, brazilAcquisition: 8,
      mvp7days: "Lista de contatos + pipeline Kanban + lembretes de follow-up por WhatsApp + registro de interações",
      mvp30days: "Integração WhatsApp, agendamento, cobrança PIX automática, relatório mensal de vendas",
      differentiationAngle: "Ultra-simples, sem jargão de CRM, WhatsApp-first, pensado para quem nunca usou CRM",
      initialChannel: "Instagram/TikTok para autônomos + SEO + parcerias com influencers de nicho",
      suggestedPricing: "Free: 30 contatos. Pro: R$39/mês. Premium: R$79/mês",
      mainRisk: "Mercado fragmentado; difícil manter simplicidade conforme adiciona features",
    },
    {
      title: "Agendador Inteligente para Barbearias",
      slug: "agendador-barbearias",
      category: "Operações",
      corePain: "Barbearias brasileiras usam agenda de papel ou WhatsApp, perdem agendamentos, têm no-shows frequentes e não conseguem controlar faturamento",
      icp: "Barbearias com 1-5 barbeiros, faturamento R$10k-60k/mês",
      painFrequency: 10, painIntensity: 7, urgency: 7, willingnessToPay: 6,
      distributionEase: 7, icpClarity: 10, mvpSimplicity: 7, implementationRisk: 8,
      competitiveSaturation: 3, brazilFit: 9, signalCount: 78,
      brazilPixNeed: 10, brazilWhatsappFit: 10, brazilPaymentLocal: 10,
      brazilSmbBehavior: 10, brazilLanguageFit: 10, brazilCulturalFit: 10,
      brazilRegulatory: 8, brazilTicketFit: 9, brazilAcquisition: 7,
      mvp7days: "Página de agendamento com link compartilhável + confirmação via WhatsApp + visão do dia para o barbeiro",
      mvp30days: "Multi-barbeiro, controle financeiro básico, lembrete anti-no-show, lista de espera, fidelidade",
      differentiationAngle: "Vertical específica (barbearia), WhatsApp nativo, sem app para baixar, link simples",
      initialChannel: "Visita presencial a barbearias + Instagram Ads geo-targetados + TikTok",
      suggestedPricing: "R$49/mês por barbearia (até 3 profissionais). R$89/mês ilimitado",
      mainRisk: "Trinks e Booksy já existem; precisa ser dramaticamente mais simples",
    },
    {
      title: "Gerador de Landing Pages com IA",
      slug: "gerador-landing-pages-ia",
      category: "Marketing",
      corePain: "Empreendedores digitais brasileiros gastam dias tentando criar landing pages no Elementor/WordPress, muitas vezes com resultado amador",
      icp: "Infoprodutores, coaches e consultores com faturamento R$5k-50k/mês",
      painFrequency: 7, painIntensity: 6, urgency: 5, willingnessToPay: 7,
      distributionEase: 6, icpClarity: 8, mvpSimplicity: 5, implementationRisk: 6,
      competitiveSaturation: 3, brazilFit: 8, signalCount: 56,
      brazilPixNeed: 8, brazilWhatsappFit: 6, brazilPaymentLocal: 8,
      brazilSmbBehavior: 8, brazilLanguageFit: 9, brazilCulturalFit: 8,
      brazilRegulatory: 8, brazilTicketFit: 7, brazilAcquisition: 7,
      mvp7days: "Descreva seu produto em 3 frases → IA gera LP completa com copy, seções, CTA → publicar com 1 clique",
      mvp30days: "A/B testing, domínio customizado, integração com Hotmart/Kiwify, analytics básico",
      differentiationAngle: "Copy em PT-BR otimizada para o mercado de infoprodutos brasileiros, templates de alta conversão",
      initialChannel: "Comunidades de infoprodutores + YouTube Ads + lançamento no PH",
      suggestedPricing: "Free: 1 LP. Pro: R$47/mês. Agency: R$147/mês",
      mainRisk: "Carrd, Typedream, e o próprio ChatGPT podem fazer algo similar",
    },
    {
      title: "Ferramenta de Onboarding de Clientes para Agências",
      slug: "onboarding-clientes-agencias",
      category: "Operações",
      corePain: "Agências digitais brasileiras perdem 2-4 semanas no onboarding de cada cliente novo, coletando acessos, briefings e documentos via e-mail e WhatsApp",
      icp: "Agências de marketing digital e desenvolvimento com 5-50 clientes ativos",
      painFrequency: 8, painIntensity: 8, urgency: 6, willingnessToPay: 8,
      distributionEase: 7, icpClarity: 9, mvpSimplicity: 7, implementationRisk: 8,
      competitiveSaturation: 6, brazilFit: 8, signalCount: 43,
      brazilPixNeed: 7, brazilWhatsappFit: 8, brazilPaymentLocal: 7,
      brazilSmbBehavior: 8, brazilLanguageFit: 9, brazilCulturalFit: 8,
      brazilRegulatory: 8, brazilTicketFit: 8, brazilAcquisition: 8,
      mvp7days: "Formulário de onboarding customizável por tipo de projeto + checklist de documentos + link compartilhável",
      mvp30days: "Templates por tipo de agência, integrações (Google, Meta, RD Station), portal do cliente, automações",
      differentiationAngle: "Específico para agências BR, integra com ferramentas locais (RD Station, Hotmart), templates prontos",
      initialChannel: "Comunidades de agências (Resultados Digitais, Grupo Agências) + LinkedIn + cold outreach",
      suggestedPricing: "Starter: R$79/mês. Pro: R$149/mês. Enterprise: R$299/mês",
      mainRisk: "Pode virar feature de ferramentas maiores; precisa criar valor proprietário",
    },
    {
      title: "Bot de Atendimento para E-commerce via WhatsApp",
      slug: "bot-atendimento-ecommerce-whatsapp",
      category: "E-commerce",
      corePain: "Lojistas de e-commerce no Brasil respondem manualmente dezenas de perguntas repetitivas por dia no WhatsApp sobre status de pedido, trocas e preços",
      icp: "Lojistas Shopify/Nuvemshop/Tray com 50-500 pedidos/mês",
      painFrequency: 10, painIntensity: 8, urgency: 8, willingnessToPay: 7,
      distributionEase: 6, icpClarity: 8, mvpSimplicity: 5, implementationRisk: 6,
      competitiveSaturation: 4, brazilFit: 10, signalCount: 156,
      brazilPixNeed: 9, brazilWhatsappFit: 10, brazilPaymentLocal: 9,
      brazilSmbBehavior: 10, brazilLanguageFit: 10, brazilCulturalFit: 10,
      brazilRegulatory: 7, brazilTicketFit: 8, brazilAcquisition: 7,
      mvp7days: "Bot no WhatsApp que responde status de pedido (integração via webhook Shopify) + FAQ configurável",
      mvp30days: "IA conversacional, catálogo de produtos, carrinho via chat, integração multi-plataforma, relatórios",
      differentiationAngle: "Focado em e-commerce BR, integração nativa com plataformas locais (Nuvemshop, Tray, Bling)",
      initialChannel: "Parcerias com plataformas de e-commerce + grupos de lojistas + Instagram",
      suggestedPricing: "R$97/mês (até 200 conversas). R$197/mês (até 1000). Enterprise: customizado",
      mainRisk: "Complexidade técnica da integração multi-plataforma; concorrentes como Zenvia e Blip",
    },
    {
      title: "Plataforma de Feedback para Apps Mobile",
      slug: "feedback-apps-mobile",
      category: "Produtividade",
      corePain: "Desenvolvedores de apps mobile não conseguem coletar feedback estruturado dos usuários além de reviews da loja, perdendo insights valiosos",
      icp: "Desenvolvedores indie e pequenos times de apps com 1k-100k downloads",
      painFrequency: 7, painIntensity: 6, urgency: 4, willingnessToPay: 6,
      distributionEase: 5, icpClarity: 7, mvpSimplicity: 5, implementationRisk: 6,
      competitiveSaturation: 4, brazilFit: 5, signalCount: 34,
      brazilPixNeed: 4, brazilWhatsappFit: 3, brazilPaymentLocal: 5,
      brazilSmbBehavior: 5, brazilLanguageFit: 5, brazilCulturalFit: 5,
      brazilRegulatory: 7, brazilTicketFit: 5, brazilAcquisition: 5,
      mvp7days: "SDK leve (React Native) + dashboard web mostrando feedback categorizado + NPS",
      mvp30days: "SDK multi-plataforma, segmentação, screenshots anotados, integração Jira/Linear",
      differentiationAngle: "Ultra-leve (< 50kb SDK), privacy-first, sem vendor lock-in",
      initialChannel: "Dev communities + GitHub + ProductHunt + blog posts técnicos",
      suggestedPricing: "Free: 100 feedbacks/mês. Pro: $19/mês. Team: $49/mês",
      mainRisk: "Instabug e Canny são incumbentes fortes; nicho pode ser pequeno demais",
    },
    {
      title: "Calculadora de Impostos para MEI/PJ",
      slug: "calculadora-impostos-mei-pj",
      category: "Financeiro",
      corePain: "MEIs e PJs simples não entendem quanto pagam de imposto, quando precisam mudar de regime e se estão no enquadramento certo, dependendo do contador para tudo",
      icp: "MEIs com faturamento R$3k-8k/mês e PJs do Simples até R$30k/mês",
      painFrequency: 8, painIntensity: 7, urgency: 7, willingnessToPay: 6,
      distributionEase: 8, icpClarity: 9, mvpSimplicity: 7, implementationRisk: 7,
      competitiveSaturation: 5, brazilFit: 10, signalCount: 91,
      brazilPixNeed: 10, brazilWhatsappFit: 8, brazilPaymentLocal: 10,
      brazilSmbBehavior: 10, brazilLanguageFit: 10, brazilCulturalFit: 10,
      brazilRegulatory: 6, brazilTicketFit: 9, brazilAcquisition: 9,
      mvp7days: "Calculadora web: insira faturamento + tipo de atividade → veja imposto estimado em cada regime (MEI, Simples, LP)",
      mvp30days: "Simulador de cenários, comparativo de regimes, alerta de limite MEI, geração de DAS, relatório para contador",
      differentiationAngle: "Linguagem simples (sem jargão fiscal), visual, mobile-first, gratuito na versão básica",
      initialChannel: "SEO (\"calculadora imposto MEI\") + YouTube + TikTok financeiro + parcerias com contadores digitais",
      suggestedPricing: "Calculadora grátis (lead gen). Pro: R$19/mês (alertas, histórico, DAS). Contador: R$49/mês por cliente",
      mainRisk: "Regulatório muda frequentemente; precisa manter tabelas atualizadas",
    },
    {
      title: "Painel de Social Proof para SaaS",
      slug: "social-proof-saas",
      category: "Marketing",
      corePain: "SaaS pequenos não têm credibilidade visual; visitantes saem do site por falta de depoimentos, logos de clientes e métricas de uso",
      icp: "Founders de SaaS em estágio inicial com < 100 clientes",
      painFrequency: 7, painIntensity: 5, urgency: 4, willingnessToPay: 5,
      distributionEase: 6, icpClarity: 7, mvpSimplicity: 8, implementationRisk: 9,
      competitiveSaturation: 3, brazilFit: 5, signalCount: 28,
      brazilPixNeed: 4, brazilWhatsappFit: 2, brazilPaymentLocal: 5,
      brazilSmbBehavior: 5, brazilLanguageFit: 5, brazilCulturalFit: 5,
      brazilRegulatory: 9, brazilTicketFit: 5, brazilAcquisition: 5,
      mvp7days: "Widget embed: coleta depoimentos via link → exibe wall of love no site + notificações de atividade recente",
      mvp30days: "A/B test de layouts, integração Stripe (mostrar # de clientes real), video testimonials, rich snippets",
      differentiationAngle: "Setup em 2 minutos, widget leve, foco em conversão comprovada com métricas",
      initialChannel: "ProductHunt + Twitter/X + Indie Hackers + blog SEO",
      suggestedPricing: "Free: 1 widget. Pro: $9/mês. Growth: $29/mês",
      mainRisk: "Mercado global competitivo (Testimonial.to, Senja); precisa de hook forte",
    },
    {
      title: "Gestor de Assinaturas para Criadores de Conteúdo BR",
      slug: "gestor-assinaturas-creators-br",
      category: "Criadores de Conteúdo",
      corePain: "Criadores de conteúdo brasileiros que vendem assinaturas (Patreon, Apoia.se, Close Friends) não têm visão unificada de assinantes, churn e receita",
      icp: "Creators brasileiros com 100-5000 assinantes pagos e faturamento R$2k-50k/mês",
      painFrequency: 8, painIntensity: 7, urgency: 5, willingnessToPay: 7,
      distributionEase: 6, icpClarity: 8, mvpSimplicity: 6, implementationRisk: 7,
      competitiveSaturation: 7, brazilFit: 9, signalCount: 45,
      brazilPixNeed: 10, brazilWhatsappFit: 7, brazilPaymentLocal: 10,
      brazilSmbBehavior: 8, brazilLanguageFit: 10, brazilCulturalFit: 9,
      brazilRegulatory: 7, brazilTicketFit: 8, brazilAcquisition: 7,
      mvp7days: "Dashboard que consolida dados do Hotmart + Apoia.se via API/CSV → mostra MRR, churn, top supporters",
      mvp30days: "Multi-plataforma, segmentação de audiência, automação de perks, comparativo de canais, previsão de receita",
      differentiationAngle: "Único painel que unifica todas as plataformas de assinatura BR (Hotmart, Kiwify, Apoia.se, Close Friends)",
      initialChannel: "Comunidades de creators + Instagram/Twitter + parcerias com plataformas",
      suggestedPricing: "Free até R$1k MRR. Pro: R$39/mês. Business: R$99/mês",
      mainRisk: "Dependência de APIs de terceiros que podem mudar; creators podem ser sensíveis a preço",
    },
    {
      title: "Automação de NF-e para Freelancers",
      slug: "automacao-nfe-freelancers",
      category: "Financeiro",
      corePain: "Freelancers PJ brasileiros emitem NF-e manualmente toda vez que recebem, processo burocrático e diferente em cada prefeitura",
      icp: "Freelancers e prestadores de serviço PJ que emitem 5-30 NF-e por mês",
      painFrequency: 9, painIntensity: 8, urgency: 7, willingnessToPay: 8,
      distributionEase: 7, icpClarity: 9, mvpSimplicity: 4, implementationRisk: 4,
      competitiveSaturation: 4, brazilFit: 10, signalCount: 103,
      brazilPixNeed: 10, brazilWhatsappFit: 8, brazilPaymentLocal: 10,
      brazilSmbBehavior: 10, brazilLanguageFit: 10, brazilCulturalFit: 10,
      brazilRegulatory: 3, brazilTicketFit: 9, brazilAcquisition: 8,
      mvp7days: "Integração com 3 prefeituras principais (SP, RJ, BH) + emissão automática quando PIX é confirmado",
      mvp30days: "Suporte a 20+ prefeituras, recorrência automática, integração contábil, relatório fiscal mensal",
      differentiationAngle: "Automatização real (não é só template), trigger por recebimento de PIX, linguagem simples",
      initialChannel: "SEO + YouTube + comunidades de devs/freelancers + parcerias com bancos digitais",
      suggestedPricing: "Free: 3 NFs/mês. Pro: R$29/mês. Business: R$69/mês",
      mainRisk: "Integração com prefeituras é extremamente complexa e instável; alto risco técnico",
    },
    {
      title: "Micro-ERP para Confeitarias e Food Service",
      slug: "micro-erp-confeitarias",
      category: "Operações",
      corePain: "Confeiteiras e pequenos negócios de alimentação controlam pedidos, custos e entregas em cadernos e WhatsApp, sem saber se estão tendo lucro",
      icp: "Confeiteiras, doceiras e pequenos food services com faturamento R$3k-20k/mês",
      painFrequency: 9, painIntensity: 8, urgency: 6, willingnessToPay: 5,
      distributionEase: 7, icpClarity: 10, mvpSimplicity: 6, implementationRisk: 7,
      competitiveSaturation: 5, brazilFit: 10, signalCount: 87,
      brazilPixNeed: 10, brazilWhatsappFit: 10, brazilPaymentLocal: 10,
      brazilSmbBehavior: 10, brazilLanguageFit: 10, brazilCulturalFit: 10,
      brazilRegulatory: 7, brazilTicketFit: 8, brazilAcquisition: 8,
      mvp7days: "Cadastro de produtos com custo de ingredientes + registro de pedidos via WhatsApp link + resumo diário de lucro",
      mvp30days: "Cardápio digital, pedido online, controle de estoque, agenda de produção, relatório mensal",
      differentiationAngle: "Ultra-simples para quem nunca usou sistema, WhatsApp como canal principal, foco em lucro real",
      initialChannel: "Instagram para confeiteiras + grupos de WhatsApp + TikTok + feiras de empreendedorismo",
      suggestedPricing: "R$29/mês básico. R$59/mês com cardápio digital. R$99/mês completo",
      mainRisk: "Público altamente sensível a preço; pode resistir a pagar por software",
    },
    {
      title: "Plataforma de Micro-Cursos por WhatsApp",
      slug: "micro-cursos-whatsapp",
      category: "Educação",
      corePain: "Criadores de conteúdo BR querem vender conhecimento mas achar que precisam de plataforma de curso complexa; alunos abandonam cursos longos",
      icp: "Especialistas e creators que querem monetizar conhecimento com cursos de 1-5 horas",
      painFrequency: 7, painIntensity: 6, urgency: 5, willingnessToPay: 7,
      distributionEase: 8, icpClarity: 7, mvpSimplicity: 6, implementationRisk: 7,
      competitiveSaturation: 5, brazilFit: 9, signalCount: 62,
      brazilPixNeed: 10, brazilWhatsappFit: 10, brazilPaymentLocal: 10,
      brazilSmbBehavior: 9, brazilLanguageFit: 10, brazilCulturalFit: 10,
      brazilRegulatory: 8, brazilTicketFit: 9, brazilAcquisition: 8,
      mvp7days: "Crie um micro-curso em 5 passos → gere link de pagamento PIX → aluno recebe aulas drip via WhatsApp",
      mvp30days: "Quizzes, certificado, comunidade, upsell automático, dashboard de alunos, analytics",
      differentiationAngle: "Entrega via WhatsApp (onde o aluno já está), PIX nativo, sem necessidade de plataforma",
      initialChannel: "Instagram Reels + TikTok + comunidades de infoprodutores + afiliados",
      suggestedPricing: "5% por venda (marketplace) ou R$49/mês flat",
      mainRisk: "WhatsApp pode restringir uso comercial; retenção de aluno em formato async",
    },
    {
      title: "Chrome Extension: AI Email Summarizer para Vendedores",
      slug: "ai-email-summarizer-vendedores",
      category: "Produtividade",
      corePain: "SDRs e vendedores recebem 50-100 emails por dia e perdem tempo lendo threads longas para extrair action items e próximos passos",
      icp: "SDRs, AEs e equipes de vendas B2B com alto volume de email",
      painFrequency: 9, painIntensity: 6, urgency: 5, willingnessToPay: 6,
      distributionEase: 8, icpClarity: 8, mvpSimplicity: 7, implementationRisk: 7,
      competitiveSaturation: 3, brazilFit: 5, signalCount: 39,
      brazilPixNeed: 3, brazilWhatsappFit: 2, brazilPaymentLocal: 4,
      brazilSmbBehavior: 5, brazilLanguageFit: 4, brazilCulturalFit: 5,
      brazilRegulatory: 8, brazilTicketFit: 4, brazilAcquisition: 5,
      mvp7days: "Chrome extension que adiciona botão no Gmail → resume email em 3 bullets + extrai action items + sugere resposta",
      mvp30days: "Integração CRM (Pipedrive, HubSpot), auto-logging, templates de resposta, analytics de tempo economizado",
      differentiationAngle: "Foco em vendas (não genérico), extrai dados de CRM relevantes, tom de resposta configurável",
      initialChannel: "Chrome Web Store + LinkedIn + ProductHunt + comunidades de vendas",
      suggestedPricing: "Free: 20 resumos/dia. Pro: $12/mês. Team: $8/mês/user",
      mainRisk: "Gmail pode incorporar feature similar; privacidade de emails é sensível",
    },
    {
      title: "Gerador de Relatórios para Personal Trainers",
      slug: "relatorios-personal-trainers",
      category: "Saúde",
      corePain: "Personal trainers brasileiros não conseguem mostrar evolução dos alunos de forma visual e profissional, dificultando retenção e justificação do preço",
      icp: "Personal trainers com 10-50 alunos ativos, cobrando R$150-500/mês por aluno",
      painFrequency: 7, painIntensity: 6, urgency: 4, willingnessToPay: 5,
      distributionEase: 7, icpClarity: 9, mvpSimplicity: 7, implementationRisk: 8,
      competitiveSaturation: 5, brazilFit: 8, signalCount: 31,
      brazilPixNeed: 8, brazilWhatsappFit: 9, brazilPaymentLocal: 8,
      brazilSmbBehavior: 8, brazilLanguageFit: 10, brazilCulturalFit: 9,
      brazilRegulatory: 8, brazilTicketFit: 7, brazilAcquisition: 7,
      mvp7days: "App web: registre medidas do aluno → gere relatório visual de evolução (gráficos, fotos antes/depois) → envie por WhatsApp",
      mvp30days: "Prescrição de treino, histórico completo, comparativo entre períodos, branding do personal",
      differentiationAngle: "Foco em retenção de aluno (não em prescrição de treino), relatório shareable, visual profissional",
      initialChannel: "Instagram para personais + parcerias com redes de academias + TikTok fitness",
      suggestedPricing: "Free: 5 alunos. Pro: R$39/mês. Premium: R$79/mês (branding)",
      mainRisk: "Concorrência de apps fitness genéricos; personal pode preferir planilha customizada",
    },
  ];

  for (const opp of opps) {
    // Calculate Brazil fit from sub-scores
    const brazilFitCalc = calculateBrazilFit(opp);
    const oppWithBrazilFit = { ...opp, brazilFit: brazilFitCalc };

    // Calculate total score — recommendation is ALWAYS derived from score
    const { totalScore } = calculateScore(oppWithBrazilFit, DEFAULT_WEIGHTS);
    const recommendation = getRecommendation(totalScore);

    db.insert(opportunities).values({
      ...oppWithBrazilFit,
      totalScore,
      recommendation,
      userDecision: null, // No manual override by default
      createdAt: now,
      updatedAt: now,
    }).run();
  }

  // ─── Evidence for top opportunities ───
  const allOpps = db.select().from(opportunities).all();

  const evidenceData: Record<string, Array<{ sourceType: string; content: string; url: string; author: string; upvotes: number; date: string; sentiment: string }>> = {
    "gerador-contratos-freelancers-br": [
      { sourceType: "reddit", content: "Toda vez que fecho um projeto novo preciso gastar 2h adaptando um modelo de contrato genérico. Já perdi cliente por não ter contrato pronto rápido.", url: "https://reddit.com/r/brdev/comments/example1", author: "dev_freelancer_br", upvotes: 187, date: "2026-03-15", sentiment: "negative" },
      { sourceType: "reddit", content: "Alguém conhece um serviço que gere contratos de prestação de serviço PJ que sejam realmente válidos juridicamente? Cansado de modelos do Google.", url: "https://reddit.com/r/brasil/comments/example2", author: "autonomo_sp", upvotes: 234, date: "2026-03-20", sentiment: "negative" },
      { sourceType: "reclameaqui", content: "Assinei um contrato mal feito com cliente e agora estou tendo problema para cobrar. Precisava de algo profissional desde o início.", url: "https://reclameaqui.com.br/example", author: "MariaFreela", upvotes: 0, date: "2026-03-10", sentiment: "negative" },
      { sourceType: "g2", content: "DocuSign is great but way too expensive for freelancers in Brazil and doesn't have local contract templates.", url: "https://g2.com/products/docusign/reviews/example", author: "Brazilian_Dev", upvotes: 12, date: "2026-02-28", sentiment: "negative" },
      { sourceType: "producthunt", content: "Launched a contract generator and got 500+ upvotes. Brazilian freelancers were 30% of our signups on day one.", url: "https://producthunt.com/posts/example", author: "maker_saas", upvotes: 523, date: "2026-03-01", sentiment: "positive" },
    ],
    "automacao-propostas-whatsapp": [
      { sourceType: "reddit", content: "Minha agência manda 20+ propostas por semana pelo WhatsApp. É tudo manual, não sei se o cliente abriu, não tenho follow-up automático. É insano.", url: "https://reddit.com/r/startups/comments/example3", author: "agencia_digital_br", upvotes: 312, date: "2026-03-18", sentiment: "negative" },
      { sourceType: "reclameaqui", content: "Uso o Proposeful mas não integra com WhatsApp que é onde meus clientes estão. Preciso de algo que funcione no fluxo real de vendas no Brasil.", url: "https://reclameaqui.com.br/example2", author: "JoaoVendas", upvotes: 0, date: "2026-03-22", sentiment: "negative" },
      { sourceType: "reddit", content: "PMEs no Brasil fazem tudo pelo WhatsApp. Se alguém fizer um sistema de propostas comerciais WhatsApp-first com tracking, vai vender fácil.", url: "https://reddit.com/r/smallbusiness/comments/example4", author: "empreendedor_br", upvotes: 156, date: "2026-03-12", sentiment: "positive" },
      { sourceType: "indiehackers", content: "Built a proposal tool for LatAm market. 70% of our users in Brazil send proposals via WhatsApp. Biggest feature request: WhatsApp integration.", url: "https://indiehackers.com/post/example", author: "latam_founder", upvotes: 89, date: "2026-03-05", sentiment: "positive" },
    ],
    "dashboard-metricas-micro-saas": [
      { sourceType: "reddit", content: "I spend 3 hours every Sunday morning updating my SaaS metrics spreadsheet. MRR from Stripe, churn calculated manually, LTV is a guess. There has to be a better way.", url: "https://reddit.com/r/SaaS/comments/example5", author: "indie_founder", upvotes: 445, date: "2026-03-19", sentiment: "negative" },
      { sourceType: "indiehackers", content: "Baremetrics is $50/mo minimum which is absurd when my MRR is $800. Need something affordable for early-stage SaaS.", url: "https://indiehackers.com/post/example2", author: "bootstrapper", upvotes: 234, date: "2026-03-08", sentiment: "negative" },
      { sourceType: "producthunt", content: "Just launched a lightweight SaaS metrics dashboard. 1000+ upvotes in 24h. Clearly there's demand for simpler, cheaper alternatives to Baremetrics.", url: "https://producthunt.com/posts/example2", author: "saas_metrics_guy", upvotes: 1023, date: "2026-02-25", sentiment: "positive" },
    ],
    "calculadora-impostos-mei-pj": [
      { sourceType: "reddit", content: "Virei MEI mês passado e não faço ideia de quanto vou pagar de imposto. Meu contador cobra R$200/mês só pra isso. Preciso de algo simples.", url: "https://reddit.com/r/brasil/comments/example6", author: "novo_mei", upvotes: 567, date: "2026-03-25", sentiment: "negative" },
      { sourceType: "reclameaqui", content: "Estourei o limite do MEI sem saber e agora vou pagar multa. Se tivesse um alerta automático isso não tinha acontecido.", url: "https://reclameaqui.com.br/example3", author: "PedroMEI", upvotes: 0, date: "2026-03-14", sentiment: "negative" },
      { sourceType: "reddit", content: "Alguém tem uma calculadora confiável para comparar MEI vs Simples vs Lucro Presumido? As que achei na internet são desatualizadas.", url: "https://reddit.com/r/investimentos/comments/example7", author: "pj_confuso", upvotes: 289, date: "2026-03-21", sentiment: "negative" },
    ],
  };

  for (const opp of allOpps) {
    const evs = evidenceData[opp.slug];
    if (evs) {
      for (const ev of evs) {
        db.insert(evidences).values({
          opportunityId: opp.id,
          ...ev,
        }).run();
      }
    }
  }

  // ─── Competitors ───
  const competitorData: Record<string, Array<{ name: string; url: string; description: string; pricing: string; weaknesses: string; marketShare: string }>> = {
    "gerador-contratos-freelancers-br": [
      { name: "Contraktor", url: "https://contraktor.com.br", description: "Plataforma brasileira de gestão de contratos digitais", pricing: "A partir de R$49/mês", weaknesses: "Foco em empresas maiores, complexo para freelancers", marketShare: "significant" },
      { name: "DocuSign", url: "https://docusign.com", description: "Líder global em assinatura digital", pricing: "A partir de $10/mês", weaknesses: "Caro, sem templates BR, sem foco em freelancers", marketShare: "dominant" },
      { name: "Clicksign", url: "https://clicksign.com", description: "Assinatura eletrônica brasileira", pricing: "A partir de R$29/mês", weaknesses: "Foco em assinatura, não em geração de contratos", marketShare: "significant" },
    ],
    "automacao-propostas-whatsapp": [
      { name: "Proposeful", url: "https://proposeful.com", description: "Ferramenta de propostas comerciais", pricing: "A partir de R$79/mês", weaknesses: "Sem integração WhatsApp, interface datada", marketShare: "niche" },
      { name: "PandaDoc", url: "https://pandadoc.com", description: "Plataforma de documentos de vendas", pricing: "A partir de $19/mês", weaknesses: "Caro para PMEs BR, sem WhatsApp, em inglês", marketShare: "significant" },
      { name: "Propofy", url: "https://propofy.com", description: "Gerador de propostas online", pricing: "Freemium", weaknesses: "Genérico, sem foco BR, sem tracking avançado", marketShare: "niche" },
    ],
    "calculadora-impostos-mei-pj": [
      { name: "Contabilizei", url: "https://contabilizei.com.br", description: "Contabilidade online para MEI e PJ", pricing: "A partir de R$89/mês", weaknesses: "É serviço de contabilidade completo, não ferramenta self-service", marketShare: "dominant" },
      { name: "Qipu", url: "https://qipu.com.br", description: "Gestão financeira para MEI", pricing: "Gratuito + premium", weaknesses: "Calculadora é básica, UX confusa", marketShare: "niche" },
      { name: "MEI Fácil", url: "https://meifacil.com", description: "App para MEI", pricing: "Gratuito + taxas", weaknesses: "Foco em pagamentos, não em planejamento tributário", marketShare: "significant" },
    ],
  };

  for (const opp of allOpps) {
    const comps = competitorData[opp.slug];
    if (comps) {
      for (const comp of comps) {
        db.insert(competitors).values({
          opportunityId: opp.id,
          ...comp,
        }).run();
      }
    }
  }

  // ─── Demo: set some user decisions to show the override feature ───
  // "Agendador Barbearias" — recommendation is build_now, but user puts it in backlog
  const barbearia = allOpps.find(o => o.slug === "agendador-barbearias");
  if (barbearia) {
    db.update(opportunities)
      .set({ userDecision: "backlog" })
      .where(eq(opportunities.id, barbearia.id))
      .run();
  }

  // "AI Email Summarizer" — recommendation is discard, but user wants to monitor
  const emailSumm = allOpps.find(o => o.slug === "ai-email-summarizer-vendedores");
  if (emailSumm) {
    db.update(opportunities)
      .set({ userDecision: "monitor" })
      .where(eq(opportunities.id, emailSumm.id))
      .run();
  }

  console.log(`Seeded: ${allOpps.length} opportunities, ${Object.values(evidenceData).flat().length} evidences, ${Object.values(competitorData).flat().length} competitors, 2 user overrides`);
}
