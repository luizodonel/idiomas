-- =============================================================================
-- EuroPass Idiomas - Curriculo Pratico Europeu (EN & PT-PT)
-- =============================================================================

-- Modulos por trilha de sobrevivencia na Europa
INSERT INTO modules (id, language, track, title, description, order_index) VALUES
('11111111-1111-4111-8111-111111111101', 'EN', 'IMMIGRATION', 'Controlo de Fronteira e Alfandega', 'Respostas objetivas para oficiais de imigracao em aeroportos europeus.', 1),
('11111111-1111-4111-8111-111111111102', 'PT_PT', 'HOUSING', 'Arrendamento e Contratos em Portugal', 'Negociacao com senhorios, caucao, fiador e leitura de contratos de arrendamento.', 2),
('11111111-1111-4111-8111-111111111103', 'EN', 'WORK_CORPORATE', 'Entrevista Tecnica e Ambiente Corporativo', 'Apresentacao profissional, pretensao salarial e comunicacao em reunioes europeias.', 3),
('11111111-1111-4111-8111-111111111104', 'EN', 'HEALTHCARE', 'Urgencia Medica e Sistema Publico (NHS / SNS)', 'Sintomas clinicos, alergias, marcacao de consulta e farmacia.', 4),
('11111111-1111-4111-8111-111111111105', 'PT_PT', 'BANKING', 'NIF, Finanças e Abertura de Conta Bancaria', 'Documentacao fiscal, recibo de vencimento e atendimento nas Financas e Seguranca Social.', 5),
('11111111-1111-4111-8111-111111111106', 'PT_PT', 'DAILY_ROUTINE', 'Falsos Amigos e Regionalismos (PT-PT vs PT-BR / UK vs US)', 'Vocabulario quotidiano sem constrangimentos em Portugal, Irlanda e Reino Unido.', 6)
ON CONFLICT (id) DO NOTHING;

-- Exercicios de Pronuncia (SPEECH_PRONUNCIATION)
INSERT INTO exercises (id, module_id, type, title, target_text, audio_prompt_url, options_json, metadata_json, order_index) VALUES
(
  '22222222-2222-4222-8222-222222222201',
  '11111111-1111-4111-8111-111111111101',
  'SPEECH_PRONUNCIATION',
  'Declaracao de Motivo de Viagem na Imigracao',
  'I am relocating to Dublin on a critical skills employment permit and I have my work contract and accommodation letter ready.',
  NULL,
  NULL,
  '{"speechLang":"en-GB","context":"Aeroporto de Dublin - Guiche de Imigracao","passingScore":80,"phoneticTips":["relocating","employment","accommodation"]}',
  1
),
(
  '22222222-2222-4222-8222-222222222202',
  '11111111-1111-4111-8111-111111111102',
  'SPEECH_PRONUNCIATION',
  'Negociacao de Renda e Caucao em Lisboa',
  'Bom dia, tenho interesse em arrendar o apartamento e gostaria de confirmar se a caucao equivale a duas rendas e se o contrato sera registado nas Financas.',
  NULL,
  NULL,
  '{"speechLang":"pt-PT","context":"Visita a imovel com senhorio em Lisboa","passingScore":80,"phoneticTips":["arrendar","caucao","Financas"]}',
  1
),
(
  '22222222-2222-4222-8222-222222222203',
  '11111111-1111-4111-8111-111111111103',
  'SPEECH_PRONUNCIATION',
  'Apresentacao em Entrevista Corporativa',
  'Over the past five years I have led cross-functional engineering teams delivering scalable cloud platforms across European markets.',
  NULL,
  NULL,
  '{"speechLang":"en-GB","context":"Entrevista tecnica com recrutador em Londres","passingScore":80,"phoneticTips":["cross-functional","scalable","European"]}',
  1
),
(
  '22222222-2222-4222-8222-222222222204',
  '11111111-1111-4111-8111-111111111104',
  'SPEECH_PRONUNCIATION',
  'Relato de Sintomas no Atendimento Medico',
  'I have had a persistent fever and shortness of breath since yesterday evening and I am allergic to penicillin.',
  NULL,
  NULL,
  '{"speechLang":"en-GB","context":"Triagem medica - NHS / Hospital Europeu","passingScore":80,"phoneticTips":["persistent","shortness","penicillin"]}',
  1
),
-- Exercicio de Role-Play Guiado (ROLEPLAY_DECISION)
(
  '22222222-2222-4222-8222-222222222205',
  '11111111-1111-4111-8111-111111111101',
  'ROLEPLAY_DECISION',
  'Simulador de Entrevista com Oficial de Imigracao',
  NULL,
  NULL,
  '{"speechLang":"en-GB","interlocutor":"Border Force Officer (Heathrow / Dublin)","startNodeId":"node_1","nodes":[{"id":"node_1","speakerText":"Good morning. What is the purpose of your visit to Europe today, and how long do you intend to stay?","hint":"Informe que veio para trabalhar ou estudar e mencione o visto ou duracao.","branches":[{"label":"Trabalho com visto de residencia","keywords":["work","job","contract","permit","visa","company","relocating"],"sampleAnswer":"I am here for work with a skilled worker visa and a permanent contract.","nextNodeId":"node_2_work","feedback":"Resposta objetiva e alinhada ao protocolo de fronteira."},{"label":"Estudo universitario","keywords":["study","university","master","course","student","college"],"sampleAnswer":"I am here to study a master degree at the university for two years.","nextNodeId":"node_2_study","feedback":"Excelente clareza ao indicar o programa academico."}]},{"id":"node_2_work","speakerText":"Could you confirm where you will be staying during your first month and whether you have your employer sponsorship letter?","hint":"Confirme o endereco temporario ou contrato de aluguel e a carta do empregador.","branches":[{"label":"Confirmar moradia e carta do empregador","keywords":["hotel","apartment","flat","address","letter","employer","contract","yes"],"sampleAnswer":"Yes, I have a temporary flat booked for thirty days and my employer sponsorship letter right here.","nextNodeId":"node_end_ok","feedback":"Documentacao verbalizada com precisao. Entrada autorizada."}]},{"id":"node_2_study","speakerText":"Do you have proof of enrolment and sufficient funds or health insurance for your stay?","hint":"Confirme matricula, comprovante financeiro e seguro saude.","branches":[{"label":"Confirmar matricula e seguro saude","keywords":["enrolment","enrollment","insurance","funds","bank","yes","proof"],"sampleAnswer":"Yes, I have my university enrolment letter, bank statement and full health insurance.","nextNodeId":"node_end_ok","feedback":"Todos os requisitos confirmados com seguranca."}]},{"id":"node_end_ok","speakerText":"Everything looks in order. Welcome to Europe and have a safe onward journey.","isEnd":true,"branches":[]}]}',
  '{"track":"IMMIGRATION"}',
  2
),
(
  '22222222-2222-4222-8222-222222222206',
  '11111111-1111-4111-8111-111111111102',
  'ROLEPLAY_DECISION',
  'Simulador de Negociacao com Senhorio em Portugal',
  NULL,
  NULL,
  '{"speechLang":"pt-PT","interlocutor":"Senhorio do Imovel (Porto / Lisboa)","startNodeId":"l_1","nodes":[{"id":"l_1","speakerText":"Boa tarde. Antes de fecharmos o arrendamento, ja tem NIF portugues e comprovativo de rendimentos ou contrato de trabalho?","hint":"Confirme que possui NIF e contrato de trabalho ou comprovativo bancario.","branches":[{"label":"Confirmar NIF e contrato","keywords":["nif","contrato","trabalho","rendimentos","sim","tenho","recibo"],"sampleAnswer":"Sim, ja tenho NIF portugues, contrato de trabalho assinado e os ultimos recibos de vencimento.","nextNodeId":"l_2","feedback":"Excelente uso dos termos locais NIF e recibo de vencimento."}]},{"id":"l_2","speakerText":"Otimo. A renda mensal e de 1.150 euros sem despesas incluidas. Aceita pagar duas rendas adiantadas mais uma caucao?","hint":"Confirme as condicoes e pergunte sobre o registo do contrato nas Financas.","branches":[{"label":"Aceitar e solicitar registo nas Financas","keywords":["aceito","concordo","financas","contrato","recibo","sim","caucao"],"sampleAnswer":"Sim, aceito as condicoes desde que o contrato seja registado nas Financas com emissao de recibo mensal.","nextNodeId":"l_end","feedback":"Negociacao segura e juridicamente correta em Portugal."}]},{"id":"l_end","speakerText":"Perfeito, contrato registado no Portal das Financas. Podemos assinar amanha de manha.","isEnd":true,"branches":[]}]}',
  '{"track":"HOUSING"}',
  2
),
-- Exercicio de Falsos Amigos & Regionalismos (REGIONAL_VOCAB)
(
  '22222222-2222-4222-8222-222222222207',
  '11111111-1111-4111-8111-111111111106',
  'REGIONAL_VOCAB',
  'Falsos Amigos e Regionalismos: PT-PT vs PT-BR e UK vs US',
  NULL,
  NULL,
  '{"questions":[{"id":"q1","variant":"PT_PT","prompt":"Em Lisboa, voce precisa esperar o onibus no ponto. Qual frase soa natural em Portugues Europeu?","wrongPhrase":"Estou esperando o onibus no ponto e tem uma fila enorme.","options":["Estou a espera do autocarro na paragem e ha uma bicha enorme.","Estou esperando o autocarro no ponto de onibus.","Estou na fila do trem esperando o ponto."],"correctIndex":0,"explanation":"Em PT-PT usa-se autocarro (onibus), paragem (ponto), bicha (fila) e a estrutura estar a + infinitivo."},{"id":"q2","variant":"PT_PT","prompt":"Voce vai fazer mestrado em Coimbra e recebe um e-mail sobre o pagamento das propinas. O que significa propinas em Portugal?","wrongPhrase":"Suborno ilegal","options":["Mensalidade ou taxa escolar/universitaria","Imposto sobre imoveis","Multa de transito"],"correctIndex":0,"explanation":"Em Portugal, propinas refere-se exclusivamente as taxas de matricula/mensalidades universitarias."},{"id":"q3","variant":"EN_UK","prompt":"Em Londres, o anuncio diz: Two-bedroom flat on the ground floor, two minutes from the underground. Qual o equivalente correto?","wrongPhrase":"Apartamento no primeiro andar perto do subsolo","options":["Apartamento de 2 quartos no terreo, perto do metro","Casa de 2 andares no primeiro piso","Quarto compartilhado no porao"],"correctIndex":0,"explanation":"No Reino Unido e Irlanda, flat significa apartamento, ground floor e o andar terreo (first floor e o 2o andar no Brasil) e underground e o metro."},{"id":"q4","variant":"PT_PT","prompt":"Ao abrir conta bancaria no Porto, o gerente pede o seu numero de telemovel e morada fiscal. O que ele esta pedindo?","wrongPhrase":"Telefone fixo e nome da mae","options":["Numero de celular e endereco fiscal cadastrado","Numero do passaporte e visto","Comprovante de vacina"],"correctIndex":0,"explanation":"Em PT-PT, telemovel equivale a celular e morada equivale a endereco residencial."}]}',
  '{"track":"DAILY_ROUTINE"}',
  1
),
-- Exercicio de Decodificacao de Documentos Oficiais (BUREAUCRACY_READING)
(
  '22222222-2222-4222-8222-222222222208',
  '11111111-1111-4111-8111-111111111105',
  'BUREAUCRACY_READING',
  'Decodificacao de Contrato de Arrendamento e Recibo de Vencimento',
  NULL,
  NULL,
  '{"documentType":"CONTRATO DE ARRENDAMENTO HABITACIONAL (PORTUGAL)","documentHeader":"MINUTA N. 2026/PT-LIS - PRAZO CERTO","documentBody":"CLAUSULA 2.a (Prazo): O presente contrato e celebrado pelo prazo certo de 12 (doze) meses, com inicio a 1 de Maio de 2026, renovando-se automaticamente por iguais periodos, salvo oposicao escrita enviada por carta registada com aviso de rececao com antecedencia minima de 120 (cento e vinte) dias.\\n\\nCLAUSULA 3.a (Renda e Caucao): A renda mensal e de EUR 1.200,00 (mil e duzentos euros), paga ate ao dia 8 de cada mes por transferencia SEPA. Na assinatura, o Segundo Outorgante entrega EUR 2.400,00 a titulo de duas rendas adiantadas e EUR 1.200,00 de caucao, devolvida no termo do contrato apos vistoria.\\n\\nCLAUSULA 5.a (Despesas): Consumo de agua, eletricidade, gas e telecomunicacoes nao estao incluidos na renda e ficam a cargo do Arrendatario. O IMI e o condominio ordinario sao da responsabilidade do Senhorio.","questions":[{"id":"b1","question":"Com quantos dias de antecedencia minima voce deve enviar carta registada caso nao queira renovar o contrato?","options":["30 dias","60 dias","120 dias","90 dias"],"correctIndex":2,"explanation":"A Clausula 2.a exige oposicao escrita por carta registada com antecedencia minima de 120 dias."},{"id":"b2","question":"Qual o valor total desembolsado no ato da assinatura do contrato (rendas adiantadas + caucao)?","options":["EUR 1.200,00","EUR 2.400,00","EUR 3.600,00","EUR 4.800,00"],"correctIndex":2,"explanation":"Sao EUR 2.400,00 (duas rendas adiantadas) + EUR 1.200,00 (caucao) = EUR 3.600,00."},{"id":"b3","question":"Quem e responsavel pelo pagamento do condominio ordinario e do IMI segundo a Clausula 5.a?","options":["O Arrendatario (inquilino)","O Senhorio (proprietario)","Dividido igualmente 50/50","A imobiliaria"],"correctIndex":1,"explanation":"A Clausula 5.a estabelece expressamente que IMI e condominio ordinario sao de responsabilidade do Senhorio."}]}',
  '{"track":"BANKING"}',
  1
)
ON CONFLICT (id) DO NOTHING;
