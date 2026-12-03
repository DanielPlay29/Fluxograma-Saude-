// =====================================================================
// Casos FICTÍCIOS da demonstração pública.
// No modo "demonstracao" o visitante só pode escolher um destes textos:
// não existe campo de relato livre, de modo que nenhum relato real é
// digitado, enviado à IA ou gravado.
//
// Os casos 1 a 7 são os relatos fictícios do Quadro 4 do TCC. Eles foram
// mantidos de propósito, inclusive os que o protótipo NÃO reconhece
// (5, 6 e 7), para que a limitação fique visível na demonstração.
// =====================================================================
export const CASOS_DEMO = [
  { id: "D1", titulo: "Garganta e febre", relato: "Estou com dor de garganta e um pouco de febre desde ontem" },
  { id: "D2", titulo: "Tosse há uma semana", relato: "Acho que estou com pneumonia, tosse forte há uma semana" },
  { id: "D3", titulo: "Dor no peito ao tossir", relato: "Sinto uma dor no peito leve só quando tusso" },
  { id: "D4", titulo: "Gripe sem falta de ar", relato: "Estou gripado, mas não tenho falta de ar" },
  { id: "D5", titulo: "Boca torta e braço fraco", relato: "Minha boca ficou torta e não consigo mexer o braço direito" },
  { id: "D6", titulo: "Febre e manchas roxas", relato: "Febre alta e apareceram manchas roxas na pele" },
  { id: "D7", titulo: "Batida na cabeça", relato: "Meu filho bateu a cabeça e está muito sonolento" },
  { id: "D8", titulo: "Vacina", relato: "Preciso tomar vacina" },
];
