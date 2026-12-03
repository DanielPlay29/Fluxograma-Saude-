// =====================================================================
// Configuração da conexão com o Supabase.
// Preencha com os dados do SEU projeto (Supabase → Project Settings → API).
//
// A "anon key" (chave pública) PODE ficar no frontend: ela não dá acesso a
// nada sozinha — todo dado é protegido pelas regras de segurança (RLS) do
// banco. NUNCA coloque aqui a "service_role key" nem a chave da Gemini API.
// =====================================================================
export const CONFIG = {
  SUPABASE_URL: "https://feutydmhtrqxflsiumij.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_u1VPeW_ISURDpFDM7KsYqw_hefmagmJ",
  // Cidade mostrada por padrão na página pública (o visitante pode trocar).
  REGIAO_PADRAO: "Uberaba - MG",

  // ---------------------------------------------------------------------
  // Modo da página pública
  //  "demonstracao" (PADRÃO, usar na versão publicada): o visitante só pode
  //     escolher casos FICTÍCIOS prontos. Não há campo de texto livre nem voz,
  //     a IA não é chamada e nada é gravado no banco.
  //  "livre": relato livre por texto/voz. SOMENTE para estudo supervisionado,
  //     com aprovação do Comitê de Ética e regras revisadas por profissionais.
  //     Nunca publicar neste modo.
  // ---------------------------------------------------------------------
  MODO_PUBLICO: "demonstracao",

  // IA experimental na página pública (só tem efeito no modo "livre").
  // Desligada por padrão: o sistema principal são as regras do banco.
  IA_PUBLICA: false,
};
