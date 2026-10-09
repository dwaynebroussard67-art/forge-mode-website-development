/* ── Global hiring copy ────────────────────────────────────────────────
 * One Careers page, many languages. English is the base copy; every other
 * locale supplies a full override set (scripts/audit-hiring.mjs fails the
 * build if a locale is missing a key, so nobody ships a half-translated
 * hiring page to a real applicant).
 *
 * Two rules kept here on purpose:
 *   1. The commission numbers, the unresolved job terms, and the ownership
 *      wording are the owner's confirmed facts. Translators rephrase, they
 *      never renegotiate — no locale may add pay, benefits, visas, or
 *      territory promises that the English page does not make.
 *   2. Country names are not translated by hand. They come from the
 *      browser's Intl.DisplayNames, so a market reads in the applicant's
 *      own language with zero maintenance (21 markets × 12 languages would
 *      otherwise be 250 strings to keep in sync).
 */
import HIRING from "../config/hiring.json";

export interface HiringLanguage {
  code: string;
  label: string;
  englishLabel: string;
  htmlLang: string;
  dir: "ltr" | "rtl";
}

export interface HiringMarket {
  id: string;
  englishLabel: string;
  countries: string[];
}

export interface HiringCopy {
  badge: string;
  titleLead: string;
  titleAccent: string;
  lede: string;
  missionLabel: string;
  missionTitle: string;
  missionP1: string;
  missionP2: string;
  missionNote: string;
  marketsLabel: string;
  marketsTitle: string;
  marketsBody: string;
  marketsOpen: string;
  anywhereElse: string;
  compLabel: string;
  compTitle: string;
  compOneTitle: string;
  compOneBody: string;
  compTeamTitle: string;
  compTeamBody: string;
  compAddonTitle: string;
  compAddonBody: string;
  compNote: string;
  compCurrency: string;
  ownershipLabel: string;
  ownershipBody: string;
  termsLabel: string;
  termsTitle: string;
  termsBody: string;
  termsWorkAuth: string;
  callPrompt: string;
  contactLabel: string;
  applyLabel: string;
  applyTitle: string;
  applyBody: string;
  privacyNote: string;
  formAria: string;
  languageSwitch: string;
  fName: string;
  fEmail: string;
  fPhone: string;
  fExperience: string;
  fChoose: string;
  expNone: string;
  expSome: string;
  expExperienced: string;
  fMarket: string;
  fMarketChoose: string;
  fLocation: string;
  fLanguage: string;
  fAvailability: string;
  fWhy: string;
  fWorkAuth: string;
  submit: string;
  submitting: string;
  successTitle: string;
  successCodeLead: string;
  successKeep: string;
  continueIntake: string;
  done: string;
  errName: string;
  errEmail: string;
  errMarket: string;
  errWorkAuth: string;
  errRate: string;
  errGeneric: string;
  errUnavailable: string;
  errInvalidMarket: string;
  errInvalidLanguage: string;
}

export const HIRING_LANGUAGES = HIRING.languages as HiringLanguage[];
export const HIRING_MARKETS = HIRING.markets as HiringMarket[];
export const DEFAULT_HIRING_LANGUAGE = String(HIRING.defaultLanguage || "en");

const EN: HiringCopy = {
  badge: "Forge Mode · Now hiring worldwide",
  titleLead: "Sales representative",
  titleAccent: "— build with us, from anywhere.",
  lede: "We are hiring sales representatives in every market we can reach: China, Brazil, Scandinavia, and everywhere in between. Help local businesses understand their website options and agree on clear scope, price, and timing before a project begins. The work is honest conversation and useful follow-through — never promising features or results we cannot deliver.",

  missionLabel: "Why we are hiring everywhere",
  missionTitle: "Take the money back from ambition.",
  missionP1:
    "The biggest players did not build local business — they billed it. Ads that stop working the month you stop paying. A listing you rent from the same people who are selling your customers. A website you never own, on a platform that raises the price when you can least afford it. Then they watched the storefronts go dark and called it the market. It was not the market. It was a transfer.",
  missionP2:
    "Forge Mode is the counter-move. A website the business owns outright. A price stated before the work starts, and a scope both sides can point at. A representative who lives in the market they serve, who answers the phone, and who gets paid when the customer gets what they paid for. Every rep we hire in another country is one more town where the money stays home instead of leaving it.",
  missionNote:
    "We say it straight and we say it true — and without names. This page does not attack individual billionaires or competitors, because the argument does not need it: local businesses keep what they earn, a rep who tells the truth closes deals, and a website you own is worth more than a listing you rent.",

  marketsLabel: "Where we are hiring",
  marketsTitle: "One Forge Mode, many front doors.",
  marketsBody:
    "Apply in your own language and pick your market. Country names below appear in the language you selected. If your country is not listed, choose “Anywhere else — worldwide”; we still want to hear from you.",
  marketsOpen: "Open markets",
  anywhereElse: "Anywhere else — worldwide",

  compLabel: "Owner-confirmed pay plan",
  compTitle: "Commission, stated plainly.",
  compOneTitle: "One-rep sale: 25%.",
  compOneBody: "For example, a $500 sale pays $125 commission.",
  compTeamTitle: "Team sale: 45% total.",
  compTeamBody:
    "Split evenly between two reps: 22.5% of the sale to each. A $500 team sale is $112.50 per rep.",
  compAddonTitle: "Add-on sale: 25%.",
  compAddonBody: "Commission is calculated on the recorded sale amount.",
  compNote:
    "The queue can record a team sale only when the second person has an active sales-rep account. Both rep-specific shares appear in their commission ledgers; the owner marks the sale paid after confirming the payouts. A recorded sale is pending — not proof that customer payment or rep payout occurred.",
  compCurrency:
    "Sale amounts and commissions are recorded in US dollars. How you are paid locally — method, currency, and timing — is confirmed with you before any offer.",

  ownershipLabel: "Long-term ownership offer",
  ownershipBody:
    "The owner’s stated offer is that each of the first five sales representatives who completes five years with Forge Mode receives a 10% ownership interest. The individual award and service terms must be recorded in a signed ownership agreement; no equity is issued by this application.",

  termsLabel: "Before accepting an offer",
  termsTitle: "We’ll confirm the job terms with you.",
  termsBody:
    "Territory, employment or contractor arrangement, schedule, base-pay terms (if any), mileage, training, and equipment have not been specified on this page. We’ll discuss them directly before you decide whether to join. No benefits, vehicle, or paid tryout are promised here.",
  termsWorkAuth:
    "You must be legally eligible to work where you live. Forge Mode does not sponsor visas or work permits at this stage, and we will never ask you to pay for training, leads, or equipment.",
  callPrompt: "Questions before you apply? Call or message the hiring contact.",
  contactLabel: "Hiring contact",

  applyLabel: "Two-minute application",
  applyTitle: "Tell us a little about yourself.",
  applyBody:
    "Your information goes to Forge Mode’s private applicant queue. We only show success if the server confirms receipt.",
  privacyNote:
    "How your details are used: this application goes to the owner’s private applicant queue on Forge Mode’s own server in Louisiana, USA, and is used only to consider you for this role. It is not sold, not shared with other companies, and this form runs no background check. If you want it removed, contact the hiring contact and it will be deleted.",
  formAria: "Sales representative application",
  languageSwitch: "Language",
  fName: "Full name",
  fEmail: "Email address",
  fPhone: "Phone (optional)",
  fExperience: "Sales experience",
  fChoose: "Choose one",
  expNone: "None yet",
  expSome: "Some",
  expExperienced: "Experienced",
  fMarket: "Where do you want to sell?",
  fMarketChoose: "Choose your market",
  fLocation: "City and country (optional)",
  fLanguage: "Preferred language for contact",
  fAvailability: "When could you start?",
  fWhy: "Why are you interested?",
  fWorkAuth: "I confirm I am legally eligible to work where I live.",
  submit: "Submit application",
  submitting: "Submitting securely…",
  successTitle: "Application received, {name}.",
  successCodeLead: "Your private application code is",
  successKeep: "Keep it private. Use it to continue to the applicant intake.",
  continueIntake: "Continue to intake",
  done: "Done",
  errName: "Enter your name so we can identify your application.",
  errEmail: "Enter a valid email address.",
  errMarket: "Choose the market where you want to sell.",
  errWorkAuth: "Please confirm you are legally eligible to work where you live.",
  errRate: "We’ve received several applications from this connection. Please try again later or call us.",
  errGeneric: "We couldn't submit this application. Please try again, or call the hiring contact.",
  errUnavailable:
    "The application service is unavailable, so your application was not submitted. Please try again later or call the hiring contact.",
  errInvalidMarket: "That market is not on our list. Please choose one of the markets shown.",
  errInvalidLanguage: "That language is not supported yet. Please choose another, or apply in English.",
};

/* ── Español ─────────────────────────────────────────────────────────── */
const ES: HiringCopy = {
  badge: "Forge Mode · Ahora contratamos en todo el mundo",
  titleLead: "Representante de ventas",
  titleAccent: "— construye con nosotros, desde cualquier lugar.",
  lede: "Estamos contratando representantes de ventas en cada mercado al que podamos llegar: China, Brasil, Escandinavia y todos los lugares intermedios. Ayuda a los negocios locales a entender sus opciones de sitio web y a acordar alcance, precio y tiempos claros antes de que empiece un proyecto. El trabajo consiste en conversaciones honestas y seguimiento útil, nunca en prometer funciones o resultados que no podemos cumplir.",

  missionLabel: "Por qué contratamos en todas partes",
  missionTitle: "Recuperemos el dinero de la ambición.",
  missionP1: "Los grandes jugadores no construyeron el negocio local: le cobraron. Anuncios que dejan de funcionar el mes en que dejas de pagar. Un listado que alquilas de los mismos que también venden a tus clientes. Un sitio web que nunca posees, en una plataforma que sube el precio cuando menos puedes pagarlo. Después vieron apagarse las vitrinas y lo llamaron el mercado. No era el mercado. Era una transferencia.",
  missionP2: "Forge Mode es la contraofensiva. Un sitio web que el negocio posee por completo. Un precio declarado antes de empezar el trabajo y un alcance al que ambas partes pueden señalar. Un representante que vive en el mercado al que sirve, que contesta el teléfono y que cobra cuando el cliente recibe lo que pagó. Cada representante que contratamos en otro país es una ciudad más donde el dinero se queda en casa en lugar de irse.",
  missionNote: "Lo decimos claro y lo decimos verdad — y sin nombres. Esta página no ataca a multimillonarios ni a competidores en lo personal, porque el argumento no lo necesita: los negocios locales conservan lo que ganan, un representante que dice la verdad cierra ventas, y un sitio web propio vale más que un listado alquilado.",

  marketsLabel: "Dónde estamos contratando",
  marketsTitle: "Un solo Forge Mode, muchas puertas de entrada.",
  marketsBody: "Postúlate en tu idioma y elige tu mercado. Los nombres de países aparecen en el idioma que seleccionaste. Si tu país no está en la lista, elige “Cualquier otro lugar — mundial”; aun así queremos saber de ti.",
  marketsOpen: "Mercados abiertos",
  anywhereElse: "Cualquier otro lugar — mundial",

  compLabel: "Plan de pago confirmado por el dueño",
  compTitle: "Comisiones, dichas con claridad.",
  compOneTitle: "Venta de un representante: 25%.",
  compOneBody: "Por ejemplo, una venta de $500 paga $125 de comisión.",
  compTeamTitle: "Venta en equipo: 45% en total.",
  compTeamBody: "Se divide en partes iguales entre dos representantes: 22.5% de la venta para cada uno. Una venta en equipo de $500 es $112.50 por representante.",
  compAddonTitle: "Venta de complementos: 25%.",
  compAddonBody: "La comisión se calcula sobre el monto de venta registrado.",
  compNote: "La fila solo puede registrar una venta en equipo si la segunda persona tiene una cuenta activa de representante. Las dos partes específicas aparecen en sus registros de comisiones; el dueño marca la venta como pagada después de confirmar los pagos. Una venta registrada está pendiente: no prueba que el cliente haya pagado ni que el representante haya cobrado.",
  compCurrency: "Los montos de venta y las comisiones se registran en dólares estadounidenses. La forma de pago local —método, moneda y plazos— se confirma contigo antes de cualquier oferta.",

  ownershipLabel: "Oferta de propiedad a largo plazo",
  ownershipBody: "La oferta declarada del dueño es que cada uno de los primeros cinco representantes de ventas que cumpla cinco años con Forge Mode reciba un 10% de participación en la propiedad. El otorgamiento individual y las condiciones de servicio deben constar en un acuerdo de propiedad firmado; esta solicitud no emite acciones.",

  termsLabel: "Antes de aceptar una oferta",
  termsTitle: "Confirmaremos las condiciones del puesto contigo.",
  termsBody: "Territorio, modalidad de empleo o de prestación de servicios, horario, condiciones de pago base (si lo hay), kilometraje, capacitación y equipo no se han especificado en esta página. Los hablaremos directamente antes de que decidas si unirte. Aquí no se prometen beneficios, vehículo ni prueba pagada.",
  termsWorkAuth: "Debes tener autorización legal para trabajar donde vives. En esta etapa Forge Mode no patrocina visas ni permisos de trabajo, y nunca te pediremos pagar por capacitación, prospectos o equipo.",
  callPrompt: "¿Preguntas antes de postularte? Llama o escribe al contacto de contratación.",
  contactLabel: "Contacto de contratación",

  applyLabel: "Solicitud de dos minutos",
  applyTitle: "Cuéntanos un poco sobre ti.",
  applyBody: "Tu información va a la fila privada de solicitantes de Forge Mode. Solo mostramos éxito si el servidor confirma la recepción.",
  privacyNote: "Cómo se usan tus datos: esta solicitud llega a la fila privada de candidatos del dueño, en el servidor propio de Forge Mode en Luisiana, EE. UU., y se usa solo para considerar tu postulación. No se vende, no se comparte con otras empresas y este formulario no realiza verificación de antecedentes. Si quieres que se elimine, escribe al contacto de contratación y se borrará.",
  formAria: "Solicitud de representante de ventas",
  languageSwitch: "Idioma",
  fName: "Nombre completo",
  fEmail: "Correo electrónico",
  fPhone: "Teléfono (opcional)",
  fExperience: "Experiencia en ventas",
  fChoose: "Elige una opción",
  expNone: "Aún ninguna",
  expSome: "Algo",
  expExperienced: "Con experiencia",
  fMarket: "¿Dónde quieres vender?",
  fMarketChoose: "Elige tu mercado",
  fLocation: "Ciudad y país (opcional)",
  fLanguage: "Idioma preferido de contacto",
  fAvailability: "¿Cuándo podrías comenzar?",
  fWhy: "¿Por qué te interesa?",
  fWorkAuth: "Confirmo que tengo autorización legal para trabajar donde vivo.",
  submit: "Enviar solicitud",
  submitting: "Enviando de forma segura…",
  successTitle: "Solicitud recibida, {name}.",
  successCodeLead: "Tu código privado de solicitud es",
  successKeep: "Guárdalo en privado. Úsalo para continuar con la recepción del solicitante.",
  continueIntake: "Continuar a la recepción",
  done: "Listo",
  errName: "Escribe tu nombre para que podamos identificar tu solicitud.",
  errEmail: "Escribe un correo electrónico válido.",
  errMarket: "Elige el mercado donde quieres vender.",
  errWorkAuth: "Confirma que tienes autorización legal para trabajar donde vives.",
  errRate: "Hemos recibido varias solicitudes desde esta conexión. Inténtalo más tarde o llámanos.",
  errGeneric: "No pudimos enviar esta solicitud. Inténtalo de nuevo o llama al contacto de contratación.",
  errUnavailable: "El servicio de solicitudes no está disponible, así que tu solicitud no se envió. Inténtalo más tarde o llama al contacto de contratación.",
  errInvalidMarket: "Ese mercado no está en nuestra lista. Elige uno de los mercados mostrados.",
  errInvalidLanguage: "Ese idioma aún no está disponible. Elige otro o postúlate en inglés.",
};

/* ── Português (Brasil) ──────────────────────────────────────────────── */
const PT_BR: HiringCopy = {
  badge: "Forge Mode · Contratando no mundo todo",
  titleLead: "Representante comercial",
  titleAccent: "— construa com a gente, de qualquer lugar.",
  lede: "Estamos contratando representantes comerciais em todos os mercados que conseguimos alcançar: China, Brasil, Escandinávia e todos os lugares entre eles. Ajude negócios locais a entender suas opções de site e a combinar escopo, preço e prazo claros antes de o projeto começar. O trabalho é conversa honesta e acompanhamento útil — nunca prometer recursos ou resultados que não podemos entregar.",

  missionLabel: "Por que estamos contratando em todo lugar",
  missionTitle: "Vamos tirar o dinheiro da ambição.",
  missionP1: "Os maiores players não construíram o negócio local — eles o cobraram. Anúncios que param de funcionar no mês em que você para de pagar. Uma listagem que você aluga justamente de quem também vende os seus clientes. Um site que nunca é seu, numa plataforma que aumenta o preço quando você menos pode pagar. Depois viram as vitrines apagarem e chamaram isso de mercado. Não era o mercado. Era uma transferência.",
  missionP2: "A Forge Mode é o contragolpe. Um site que o negócio possui por inteiro. Um preço declarado antes de o trabalho começar e um escopo que os dois lados podem apontar. Um representante que vive no mercado que atende, que atende o telefone e que recebe quando o cliente recebe o que pagou. Cada representante que contratamos em outro país é mais uma cidade onde o dinheiro fica em casa em vez de ir embora.",
  missionNote: "Falamos direto e falamos a verdade — e sem nomes. Esta página não ataca bilionários ou concorrentes pessoalmente, porque o argumento não precisa disso: negócios locais ficam com o que ganham, um representante que diz a verdade fecha vendas, e um site próprio vale mais do que uma listagem alugada.",

  marketsLabel: "Onde estamos contratando",
  marketsTitle: "Uma Forge Mode, muitas portas de entrada.",
  marketsBody: "Candidate-se no seu idioma e escolha o seu mercado. Os nomes dos países aparecem no idioma que você selecionou. Se o seu país não estiver na lista, escolha “Qualquer outro lugar — mundial”; ainda assim queremos ouvir você.",
  marketsOpen: "Mercados abertos",
  anywhereElse: "Qualquer outro lugar — mundial",

  compLabel: "Plano de pagamento confirmado pelo dono",
  compTitle: "Comissão, dita com clareza.",
  compOneTitle: "Venda de um representante: 25%.",
  compOneBody: "Por exemplo, uma venda de $500 paga $125 de comissão.",
  compTeamTitle: "Venda em equipe: 45% no total.",
  compTeamBody: "Dividida igualmente entre dois representantes: 22.5% da venda para cada um. Uma venda em equipe de $500 é $112.50 por representante.",
  compAddonTitle: "Venda de adicional: 25%.",
  compAddonBody: "A comissão é calculada sobre o valor de venda registrado.",
  compNote: "A fila só registra uma venda em equipe quando a segunda pessoa tem uma conta ativa de representante. As duas partes específicas aparecem nos registros de comissão de cada um; o dono marca a venda como paga depois de confirmar os pagamentos. Uma venda registrada está pendente — não é prova de que o cliente pagou ou de que o representante recebeu.",
  compCurrency: "Valores de venda e comissões são registrados em dólares americanos. A forma de pagamento local — método, moeda e prazo — é combinada com você antes de qualquer oferta.",

  ownershipLabel: "Oferta de participação de longo prazo",
  ownershipBody: "A oferta declarada pelo dono é que cada um dos cinco primeiros representantes comerciais que completar cinco anos na Forge Mode receba 10% de participação na empresa. A concessão individual e as condições de serviço precisam constar de um contrato de participação assinado; esta candidatura não emite cotas.",

  termsLabel: "Antes de aceitar uma oferta",
  termsTitle: "Vamos confirmar as condições do trabalho com você.",
  termsBody: "Território, regime de contratação (emprego ou prestação de serviço), horário, condições de pagamento base (se houver), deslocamento, treinamento e equipamento não foram especificados nesta página. Vamos conversar sobre isso diretamente antes de você decidir se quer entrar. Nenhum benefício, veículo ou período de teste remunerado é prometido aqui.",
  termsWorkAuth: "Você precisa ter autorização legal para trabalhar onde mora. Neste momento a Forge Mode não patrocina vistos nem autorizações de trabalho, e nunca vamos pedir que você pague por treinamento, contatos ou equipamento.",
  callPrompt: "Dúvidas antes de se candidatar? Ligue ou mande mensagem para o contato de contratação.",
  contactLabel: "Contato de contratação",

  applyLabel: "Candidatura de dois minutos",
  applyTitle: "Conte um pouco sobre você.",
  applyBody: "Suas informações vão para a fila privada de candidatos da Forge Mode. Só mostramos sucesso se o servidor confirmar o recebimento.",
  privacyNote: "Como seus dados são usados: esta candidatura vai para a fila privada de candidatos do dono, no servidor próprio da Forge Mode na Louisiana, EUA, e é usada apenas para avaliar sua candidatura. Ela não é vendida, não é compartilhada com outras empresas e este formulário não faz verificação de antecedentes. Se quiser que seja removida, fale com o contato de contratação e ela será apagada.",
  formAria: "Candidatura para representante comercial",
  languageSwitch: "Idioma",
  fName: "Nome completo",
  fEmail: "E-mail",
  fPhone: "Telefone (opcional)",
  fExperience: "Experiência em vendas",
  fChoose: "Escolha uma opção",
  expNone: "Nenhuma ainda",
  expSome: "Alguma",
  expExperienced: "Experiente",
  fMarket: "Onde você quer vender?",
  fMarketChoose: "Escolha o seu mercado",
  fLocation: "Cidade e país (opcional)",
  fLanguage: "Idioma preferido para contato",
  fAvailability: "Quando você poderia começar?",
  fWhy: "Por que você tem interesse?",
  fWorkAuth: "Confirmo que tenho autorização legal para trabalhar onde moro.",
  submit: "Enviar candidatura",
  submitting: "Enviando com segurança…",
  successTitle: "Candidatura recebida, {name}.",
  successCodeLead: "Seu código privado de candidatura é",
  successKeep: "Mantenha-o em sigilo. Use-o para continuar na recepção do candidato.",
  continueIntake: "Continuar para a recepção",
  done: "Pronto",
  errName: "Digite seu nome para que possamos identificar sua candidatura.",
  errEmail: "Digite um e-mail válido.",
  errMarket: "Escolha o mercado onde você quer vender.",
  errWorkAuth: "Confirme que você tem autorização legal para trabalhar onde mora.",
  errRate: "Recebemos várias candidaturas desta conexão. Tente mais tarde ou ligue para nós.",
  errGeneric: "Não conseguimos enviar esta candidatura. Tente de novo ou ligue para o contato de contratação.",
  errUnavailable: "O serviço de candidaturas está indisponível, então sua candidatura não foi enviada. Tente mais tarde ou ligue para o contato de contratação.",
  errInvalidMarket: "Esse mercado não está na nossa lista. Escolha um dos mercados exibidos.",
  errInvalidLanguage: "Esse idioma ainda não é suportado. Escolha outro ou candidate-se em inglês.",
};

/* ── Français ────────────────────────────────────────────────────────── */
const FR: HiringCopy = {
  badge: "Forge Mode · Recrutement dans le monde entier",
  titleLead: "Représentant commercial",
  titleAccent: "— construisez avec nous, où que vous soyez.",
  lede: "Nous recrutons des représentants commerciaux dans tous les marchés que nous pouvons atteindre : la Chine, le Brésil, la Scandinavie et partout ailleurs. Aidez les entreprises locales à comprendre leurs options de site web et à convenir d’un périmètre, d’un prix et d’un calendrier clairs avant de commencer un projet. Le travail repose sur des conversations honnêtes et un suivi utile — jamais sur des promesses de fonctionnalités ou de résultats que nous ne pouvons pas tenir.",

  missionLabel: "Pourquoi nous recrutons partout",
  missionTitle: "Reprenons l’argent à l’ambition.",
  missionP1: "Les plus grands acteurs n’ont pas construit le commerce local — ils l’ont facturé. Des publicités qui cessent de fonctionner le mois où vous cessez de payer. Un annuaire que vous louez auprès de ceux qui vendent aussi vos clients. Un site web que vous ne possédez jamais, sur une plateforme qui augmente le prix quand vous pouvez le moins payer. Puis ils ont regardé les vitrines s’éteindre et ils ont appelé cela le marché. Ce n’était pas le marché. C’était un transfert.",
  missionP2: "Forge Mode est la contre-attaque. Un site que l’entreprise possède pleinement. Un prix annoncé avant le début du travail et un périmètre que les deux parties peuvent montrer du doigt. Un représentant qui vit dans le marché qu’il sert, qui répond au téléphone et qui est payé quand le client obtient ce qu’il a payé. Chaque représentant recruté dans un autre pays est une ville de plus où l’argent reste à la maison au lieu d’en partir.",
  missionNote: "Nous le disons simplement et nous le disons vrai — et sans noms. Cette page n’attaque aucun milliardaire ni concurrent personnellement, car l’argument n’en a pas besoin : les entreprises locales gardent ce qu’elles gagnent, un représentant qui dit la vérité conclut des ventes, et un site que l’on possède vaut plus qu’un annuaire que l’on loue.",

  marketsLabel: "Où nous recrutons",
  marketsTitle: "Un seul Forge Mode, plusieurs portes d’entrée.",
  marketsBody: "Postulez dans votre langue et choisissez votre marché. Les noms de pays ci-dessous s’affichent dans la langue sélectionnée. Si votre pays n’apparaît pas, choisissez « Ailleurs dans le monde » ; nous voulons quand même vous lire.",
  marketsOpen: "Marchés ouverts",
  anywhereElse: "Ailleurs dans le monde",

  compLabel: "Plan de rémunération confirmé par le propriétaire",
  compTitle: "La commission, énoncée clairement.",
  compOneTitle: "Vente d’un seul représentant : 25 %.",
  compOneBody: "Par exemple, une vente de 500 $ rapporte 125 $ de commission.",
  compTeamTitle: "Vente en équipe : 45 % au total.",
  compTeamBody: "Répartis à parts égales entre deux représentants : 22,5 % de la vente chacun. Une vente en équipe de 500 $ donne 112,50 $ par représentant.",
  compAddonTitle: "Vente d’un module complémentaire : 25 %.",
  compAddonBody: "La commission est calculée sur le montant de la vente enregistré.",
  compNote: "La file ne peut enregistrer une vente en équipe que si la deuxième personne possède un compte de représentant actif. Les deux parts spécifiques apparaissent dans leurs registres de commissions ; le propriétaire marque la vente payée après avoir vérifié les versements. Une vente enregistrée est en attente — elle ne prouve ni le paiement du client ni le versement au représentant.",
  compCurrency: "Les montants des ventes et les commissions sont enregistrés en dollars américains. La manière dont vous êtes payé localement — moyen, devise et délai — est confirmée avec vous avant toute offre.",

  ownershipLabel: "Offre de participation à long terme",
  ownershipBody: "L’offre déclarée du propriétaire est que chacun des cinq premiers représentants commerciaux ayant accompli cinq ans chez Forge Mode reçoive 10 % du capital. L’attribution individuelle et les conditions de service doivent figurer dans un accord de participation signé ; cette candidature n’émet aucun titre.",

  termsLabel: "Avant d’accepter une offre",
  termsTitle: "Nous confirmerons les conditions du poste avec vous.",
  termsBody: "Le territoire, le statut (salarié ou prestataire), l’horaire, les conditions de salaire de base (le cas échéant), les frais kilométriques, la formation et l’équipement n’ont pas été précisés sur cette page. Nous en discuterons directement avant que vous décidiez de nous rejoindre. Aucun avantage, véhicule ou période d’essai rémunérée n’est promis ici.",
  termsWorkAuth: "Vous devez être légalement autorisé à travailler là où vous vivez. À ce stade, Forge Mode ne parraine ni visa ni permis de travail, et nous ne vous demanderons jamais de payer pour la formation, les prospects ou l’équipement.",
  callPrompt: "Des questions avant de postuler ? Appelez ou écrivez au contact de recrutement.",
  contactLabel: "Contact de recrutement",

  applyLabel: "Candidature en deux minutes",
  applyTitle: "Parlez-nous un peu de vous.",
  applyBody: "Vos informations rejoignent la file privée des candidats de Forge Mode. Nous n’affichons un succès que si le serveur confirme la réception.",
  privacyNote: "Comment vos données sont utilisées : cette candidature arrive dans la file privée du propriétaire, sur le serveur de Forge Mode en Louisiane (États-Unis), et sert uniquement à examiner votre candidature. Elle n’est ni vendue ni partagée avec d’autres entreprises, et ce formulaire n’effectue aucune vérification d’antécédents. Pour la faire supprimer, écrivez au contact de recrutement.",
  formAria: "Candidature de représentant commercial",
  languageSwitch: "Langue",
  fName: "Nom complet",
  fEmail: "Adresse e-mail",
  fPhone: "Téléphone (facultatif)",
  fExperience: "Expérience en vente",
  fChoose: "Choisissez une option",
  expNone: "Aucune pour l’instant",
  expSome: "Un peu",
  expExperienced: "Expérimenté",
  fMarket: "Où souhaitez-vous vendre ?",
  fMarketChoose: "Choisissez votre marché",
  fLocation: "Ville et pays (facultatif)",
  fLanguage: "Langue préférée pour vous contacter",
  fAvailability: "Quand pourriez-vous commencer ?",
  fWhy: "Pourquoi êtes-vous intéressé ?",
  fWorkAuth: "Je confirme que je suis légalement autorisé à travailler là où je vis.",
  submit: "Envoyer la candidature",
  submitting: "Envoi sécurisé…",
  successTitle: "Candidature reçue, {name}.",
  successCodeLead: "Votre code de candidature privé est",
  successKeep: "Gardez-le confidentiel. Il sert à continuer vers l’accueil des candidats.",
  continueIntake: "Continuer vers l’accueil",
  done: "Terminé",
  errName: "Indiquez votre nom afin que nous puissions identifier votre candidature.",
  errEmail: "Indiquez une adresse e-mail valide.",
  errMarket: "Choisissez le marché où vous souhaitez vendre.",
  errWorkAuth: "Veuillez confirmer que vous êtes légalement autorisé à travailler là où vous vivez.",
  errRate: "Nous avons reçu plusieurs candidatures depuis cette connexion. Réessayez plus tard ou appelez-nous.",
  errGeneric: "Nous n’avons pas pu envoyer cette candidature. Réessayez ou appelez le contact de recrutement.",
  errUnavailable: "Le service de candidature est indisponible ; votre candidature n’a pas été envoyée. Réessayez plus tard ou appelez le contact de recrutement.",
  errInvalidMarket: "Ce marché ne figure pas dans notre liste. Choisissez l’un des marchés affichés.",
  errInvalidLanguage: "Cette langue n’est pas encore prise en charge. Choisissez-en une autre ou postulez en anglais.",
};

/* ── Deutsch ─────────────────────────────────────────────────────────── */
const DE: HiringCopy = {
  badge: "Forge Mode · Wir stellen weltweit ein",
  titleLead: "Vertriebsmitarbeiter",
  titleAccent: "— bauen Sie mit uns auf, von überall.",
  lede: "Wir stellen Vertriebsmitarbeiter in jedem Markt ein, den wir erreichen können: China, Brasilien, Skandinavien und überall dazwischen. Helfen Sie lokalen Unternehmen, ihre Website-Optionen zu verstehen, und vereinbaren Sie Umfang, Preis und Zeitplan, bevor ein Projekt beginnt. Die Arbeit besteht aus ehrlichen Gesprächen und verlässlicher Nachbereitung — niemals aus Versprechen, die wir nicht halten können.",

  missionLabel: "Warum wir überall einstellen",
  missionTitle: "Wir holen das Geld aus der Gier zurück.",
  missionP1: "Die größten Anbieter haben das lokale Geschäft nicht aufgebaut — sie haben es abkassiert. Anzeigen, die in dem Monat aufhören zu wirken, in dem Sie aufhören zu zahlen. Ein Eintrag, den Sie ausgerechnet von denen mieten, die Ihre Kunden ebenfalls verkaufen. Eine Website, die Ihnen nie gehört, auf einer Plattform, die den Preis erhöht, wenn Sie ihn am wenigsten zahlen können. Dann sahen sie zu, wie die Schaufenster dunkel wurden, und nannten es den Markt. Es war nicht der Markt. Es war eine Umverteilung.",
  missionP2: "Forge Mode ist der Gegenzug. Eine Website, die dem Unternehmen ganz gehört. Ein Preis, der vor Arbeitsbeginn genannt wird, und ein Umfang, auf den beide Seiten zeigen können. Ein Mitarbeiter, der in dem Markt lebt, den er betreut, der ans Telefon geht und der bezahlt wird, wenn der Kunde bekommt, wofür er bezahlt hat. Jeder Mitarbeiter, den wir in einem anderen Land einstellen, ist eine Stadt mehr, in der das Geld zu Hause bleibt, statt abzufließen.",
  missionNote: "Wir sagen es klar und wir sagen es wahr — und ohne Namen. Diese Seite greift keine Milliardäre oder Wettbewerber persönlich an, denn das Argument braucht das nicht: lokale Unternehmen behalten, was sie verdienen, ein Mitarbeiter, der die Wahrheit sagt, macht Abschlüsse, und eine eigene Website ist mehr wert als ein gemieteter Eintrag.",

  marketsLabel: "Wo wir einstellen",
  marketsTitle: "Ein Forge Mode, viele Eingangstüren.",
  marketsBody: "Bewerben Sie sich in Ihrer Sprache und wählen Sie Ihren Markt. Die Ländernamen unten erscheinen in der gewählten Sprache. Wenn Ihr Land nicht aufgeführt ist, wählen Sie „Überall sonst — weltweit“; wir möchten trotzdem von Ihnen hören.",
  marketsOpen: "Offene Märkte",
  anywhereElse: "Überall sonst — weltweit",

  compLabel: "Vom Inhaber bestätigter Vergütungsplan",
  compTitle: "Provision, klar benannt.",
  compOneTitle: "Verkauf durch einen Mitarbeiter: 25 %.",
  compOneBody: "Beispiel: Ein Verkauf über 500 $ zahlt 125 $ Provision.",
  compTeamTitle: "Teamverkauf: 45 % insgesamt.",
  compTeamBody: "Gleichmäßig auf zwei Mitarbeiter aufgeteilt: je 22,5 % des Verkaufs. Ein Teamverkauf über 500 $ ergibt 112,50 $ pro Mitarbeiter.",
  compAddonTitle: "Zusatzverkauf: 25 %.",
  compAddonBody: "Die Provision wird auf den erfassten Verkaufsbetrag berechnet.",
  compNote: "Die Warteschlange kann einen Teamverkauf nur erfassen, wenn die zweite Person ein aktives Vertriebskonto hat. Beide anteiligen Beträge erscheinen in ihren Provisionsübersichten; der Inhaber markiert den Verkauf als bezahlt, nachdem die Auszahlungen bestätigt sind. Ein erfasster Verkauf ist ausstehend — kein Beweis, dass Kunde oder Mitarbeiter Geld erhalten haben.",
  compCurrency: "Verkaufsbeträge und Provisionen werden in US-Dollar erfasst. Wie Sie vor Ort bezahlt werden — Methode, Währung und Zeitpunkt — wird vor einem Angebot mit Ihnen geklärt.",

  ownershipLabel: "Langfristiges Beteiligungsangebot",
  ownershipBody: "Das erklärte Angebot des Inhabers lautet, dass jeder der ersten fünf Vertriebsmitarbeiter, der fünf Jahre bei Forge Mode vollendet, eine Beteiligung von 10 % erhält. Die einzelne Zusage und die Dienstzeiten müssen in einer unterzeichneten Beteiligungsvereinbarung festgehalten werden; durch diese Bewerbung werden keine Anteile ausgegeben.",

  termsLabel: "Bevor Sie ein Angebot annehmen",
  termsTitle: "Wir klären die Arbeitsbedingungen mit Ihnen.",
  termsBody: "Gebiet, Anstellungs- oder Auftragsverhältnis, Arbeitszeiten, Grundvergütung (falls vorhanden), Fahrtkosten, Schulung und Ausstattung wurden auf dieser Seite nicht angegeben. Wir besprechen das direkt, bevor Sie sich entscheiden. Leistungen, Fahrzeug oder bezahlte Probezeit werden hier nicht versprochen.",
  termsWorkAuth: "Sie müssen rechtmäßig dort arbeiten dürfen, wo Sie leben. Forge Mode sponsert derzeit keine Visa oder Arbeitserlaubnisse, und wir werden niemals verlangen, dass Sie für Schulung, Kontakte oder Ausstattung bezahlen.",
  callPrompt: "Fragen vor der Bewerbung? Rufen Sie den Ansprechpartner an oder schreiben Sie ihm.",
  contactLabel: "Ansprechpartner für Einstellungen",

  applyLabel: "Bewerbung in zwei Minuten",
  applyTitle: "Erzählen Sie uns ein wenig von sich.",
  applyBody: "Ihre Angaben gehen in die private Bewerberliste von Forge Mode. Erfolg zeigen wir nur an, wenn der Server den Eingang bestätigt.",
  privacyNote: "Wie Ihre Angaben verwendet werden: Diese Bewerbung geht in die private Bewerberliste des Inhabers auf dem eigenen Server von Forge Mode in Louisiana, USA, und wird nur verwendet, um Sie für diese Stelle zu berücksichtigen. Sie wird nicht verkauft und nicht an andere Unternehmen weitergegeben; dieses Formular führt keine Hintergrundprüfung durch. Wenn sie gelöscht werden soll, schreiben Sie dem Ansprechpartner für Einstellungen.",
  formAria: "Bewerbung als Vertriebsmitarbeiter",
  languageSwitch: "Sprache",
  fName: "Vollständiger Name",
  fEmail: "E-Mail-Adresse",
  fPhone: "Telefon (optional)",
  fExperience: "Vertriebserfahrung",
  fChoose: "Bitte wählen",
  expNone: "Noch keine",
  expSome: "Etwas",
  expExperienced: "Erfahren",
  fMarket: "Wo möchten Sie verkaufen?",
  fMarketChoose: "Wählen Sie Ihren Markt",
  fLocation: "Stadt und Land (optional)",
  fLanguage: "Bevorzugte Kontaktsprache",
  fAvailability: "Wann könnten Sie anfangen?",
  fWhy: "Warum interessiert Sie das?",
  fWorkAuth: "Ich bestätige, dass ich dort, wo ich lebe, rechtmäßig arbeiten darf.",
  submit: "Bewerbung absenden",
  submitting: "Wird sicher übermittelt…",
  successTitle: "Bewerbung eingegangen, {name}.",
  successCodeLead: "Ihr privater Bewerbungscode lautet",
  successKeep: "Behalten Sie ihn für sich. Damit geht es weiter zur Bewerberaufnahme.",
  continueIntake: "Weiter zur Aufnahme",
  done: "Fertig",
  errName: "Geben Sie Ihren Namen an, damit wir die Bewerbung zuordnen können.",
  errEmail: "Geben Sie eine gültige E-Mail-Adresse an.",
  errMarket: "Wählen Sie den Markt, in dem Sie verkaufen möchten.",
  errWorkAuth: "Bitte bestätigen Sie, dass Sie dort, wo Sie leben, rechtmäßig arbeiten dürfen.",
  errRate: "Von dieser Verbindung gingen mehrere Bewerbungen ein. Versuchen Sie es später erneut oder rufen Sie uns an.",
  errGeneric: "Wir konnten diese Bewerbung nicht übermitteln. Versuchen Sie es erneut oder rufen Sie den Ansprechpartner an.",
  errUnavailable: "Der Bewerbungsdienst ist nicht verfügbar, daher wurde Ihre Bewerbung nicht übermittelt. Versuchen Sie es später erneut oder rufen Sie den Ansprechpartner an.",
  errInvalidMarket: "Dieser Markt steht nicht auf unserer Liste. Bitte wählen Sie einen der angezeigten Märkte.",
  errInvalidLanguage: "Diese Sprache wird noch nicht unterstützt. Bitte wählen Sie eine andere oder bewerben Sie sich auf Englisch.",
};

/* ── Svenska ─────────────────────────────────────────────────────────── */
const SV: HiringCopy = {
  badge: "Forge Mode · Vi anställer över hela världen",
  titleLead: "Säljare",
  titleAccent: "— bygg med oss, var du än är.",
  lede: "Vi anställer säljare på varje marknad vi kan nå: Kina, Brasilien, Skandinavien och överallt däremellan. Hjälp lokala företag att förstå sina webbplatsalternativ och komma överens om tydlig omfattning, pris och tidplan innan ett projekt börjar. Arbetet handlar om ärliga samtal och användbar uppföljning — aldrig att lova funktioner eller resultat vi inte kan leverera.",

  missionLabel: "Därför anställer vi överallt",
  missionTitle: "Ta tillbaka pengarna från girigheten.",
  missionP1: "De största aktörerna byggde inte upp det lokala näringslivet — de fakturerade det. Annonser som slutar fungera samma månad som du slutar betala. En listning du hyr av dem som också säljer dina kunder. En webbplats du aldrig äger, på en plattform som höjer priset när du minst kan betala det. Sedan såg de skyltfönstren slockna och kallade det marknaden. Det var inte marknaden. Det var en överföring.",
  missionP2: "Forge Mode är motdraget. En webbplats företaget äger helt. Ett pris som anges innan arbetet börjar och en omfattning båda parter kan peka på. En säljare som bor på den marknad hen servar, som svarar i telefon och som får betalt när kunden får det hen betalat för. Varje säljare vi anställer i ett annat land är en stad till där pengarna stannar hemma i stället för att lämna.",
  missionNote: "Vi säger det rakt ut och vi säger det sant — och utan namn. Den här sidan angriper inga miljardärer eller konkurrenter personligen, för argumentet behöver det inte: lokala företag behåller det de tjänar, en säljare som talar sanning får affärer, och en webbplats man äger är mer värd än en listning man hyr.",

  marketsLabel: "Var vi anställer",
  marketsTitle: "Ett Forge Mode, många ingångar.",
  marketsBody: "Ansök på ditt eget språk och välj din marknad. Landsnamnen nedan visas på det språk du valt. Om ditt land saknas, välj ”Var som helst annars — världsomspännande”; vi vill ändå höra från dig.",
  marketsOpen: "Öppna marknader",
  anywhereElse: "Var som helst annars — världsomspännande",

  compLabel: "Ägarfastställd ersättningsmodell",
  compTitle: "Provision, klart uttalad.",
  compOneTitle: "En säljares affär: 25 %.",
  compOneBody: "Till exempel ger en affär på 500 $ 125 $ i provision.",
  compTeamTitle: "Teamaffär: 45 % totalt.",
  compTeamBody: "Delas lika mellan två säljare: 22,5 % av affären var. En teamaffär på 500 $ ger 112,50 $ per säljare.",
  compAddonTitle: "Tilläggsaffär: 25 %.",
  compAddonBody: "Provisionen räknas på den registrerade affärssumman.",
  compNote: "Kön kan bara registrera en teamaffär om den andra personen har ett aktivt säljarkonto. Båda säljarspecifika andelar syns i deras provisionsregister; ägaren markerar affären som betald efter att utbetalningarna bekräftats. En registrerad affär är väntande — inget bevis på att kund eller säljare fått pengar.",
  compCurrency: "Affärssummor och provisioner registreras i amerikanska dollar. Hur du betalas lokalt — metod, valuta och tid — bekräftas med dig innan ett erbjudande.",

  ownershipLabel: "Långsiktigt ägarerbjudande",
  ownershipBody: "Ägarens uttalade erbjudande är att var och en av de första fem säljare som fullgör fem år med Forge Mode får en ägarandel på 10 %. Den enskilda tilldelningen och tjänstevillkoren måste dokumenteras i ett undertecknat ägaravtal; denna ansökan ger inga aktier.",

  termsLabel: "Innan du tackar ja till ett erbjudande",
  termsTitle: "Vi bekräftar anställningsvillkoren med dig.",
  termsBody: "Distrikt, anställnings- eller uppdragsform, schema, villkor för grundlön (om sådan finns), reseersättning, utbildning och utrustning har inte angetts på denna sida. Vi går igenom dem direkt med dig innan du bestämmer dig. Inga förmåner, bil eller betald provperiod utlovas här.",
  termsWorkAuth: "Du måste ha laglig rätt att arbeta där du bor. Forge Mode sponsrar inte visum eller arbetstillstånd i det här skedet, och vi kommer aldrig att be dig betala för utbildning, kundämnen eller utrustning.",
  callPrompt: "Frågor innan du ansöker? Ring eller skriv till rekryteringskontakten.",
  contactLabel: "Rekryteringskontakt",

  applyLabel: "Ansökan på två minuter",
  applyTitle: "Berätta lite om dig själv.",
  applyBody: "Dina uppgifter hamnar i Forge Modes privata sökandekö. Vi visar lyckat resultat bara om servern bekräftar mottagandet.",
  privacyNote: "Så används dina uppgifter: ansökan hamnar i ägarens privata sökandekö på Forge Modes egen server i Louisiana, USA, och används bara för att bedöma din ansökan. Den säljs inte, delas inte med andra företag och formuläret gör ingen bakgrundskontroll. Vill du att den tas bort skriver du till rekryteringskontakten.",
  formAria: "Ansökan som säljare",
  languageSwitch: "Språk",
  fName: "Fullständigt namn",
  fEmail: "E-postadress",
  fPhone: "Telefon (valfritt)",
  fExperience: "Säljerfarenhet",
  fChoose: "Välj ett alternativ",
  expNone: "Ingen ännu",
  expSome: "En del",
  expExperienced: "Erfaren",
  fMarket: "Var vill du sälja?",
  fMarketChoose: "Välj din marknad",
  fLocation: "Stad och land (valfritt)",
  fLanguage: "Föredraget språk för kontakt",
  fAvailability: "När kan du börja?",
  fWhy: "Varför är du intresserad?",
  fWorkAuth: "Jag bekräftar att jag har laglig rätt att arbeta där jag bor.",
  submit: "Skicka ansökan",
  submitting: "Skickas säkert…",
  successTitle: "Ansökan mottagen, {name}.",
  successCodeLead: "Din privata ansökningskod är",
  successKeep: "Håll den hemlig. Använd den för att gå vidare till sökandemottagningen.",
  continueIntake: "Fortsätt till mottagningen",
  done: "Klar",
  errName: "Ange ditt namn så att vi kan identifiera din ansökan.",
  errEmail: "Ange en giltig e-postadress.",
  errMarket: "Välj den marknad där du vill sälja.",
  errWorkAuth: "Bekräfta att du har laglig rätt att arbeta där du bor.",
  errRate: "Vi har tagit emot flera ansökningar från denna anslutning. Försök igen senare eller ring oss.",
  errGeneric: "Vi kunde inte skicka din ansökan. Försök igen eller ring rekryteringskontakten.",
  errUnavailable: "Ansökningstjänsten är otillgänglig, så din ansökan skickades inte. Försök igen senare eller ring rekryteringskontakten.",
  errInvalidMarket: "Den marknaden finns inte i vår lista. Välj en av marknaderna som visas.",
  errInvalidLanguage: "Det språket stöds inte än. Välj ett annat eller ansök på engelska.",
};

/* ── Norsk (bokmål) ──────────────────────────────────────────────────── */
const NB: HiringCopy = {
  badge: "Forge Mode · Vi ansetter over hele verden",
  titleLead: "Salgsrepresentant",
  titleAccent: "— bygg med oss, uansett hvor du er.",
  lede: "Vi ansetter salgsrepresentanter i hvert marked vi kan nå: Kina, Brasil, Skandinavia og overalt imellom. Hjelp lokale bedrifter å forstå nettstedsalternativene sine og bli enige om tydelig omfang, pris og framdrift før et prosjekt starter. Jobben handler om ærlige samtaler og nyttig oppfølging — aldri å love funksjoner eller resultater vi ikke kan levere.",

  missionLabel: "Derfor ansetter vi overalt",
  missionTitle: "Ta pengene tilbake fra grådigheten.",
  missionP1: "De største aktørene bygget ikke opp det lokale næringslivet — de fakturerte det. Annonser som slutter å virke samme måned som du slutter å betale. En oppføring du leier av dem som også selger kundene dine. Et nettsted du aldri eier, på en plattform som øker prisen når du minst kan betale den. Så såg de butikkvinduene slukke og kalte det markedet. Det var ikke markedet. Det var en overføring.",
  missionP2: "Forge Mode er mottrekket. Et nettsted bedriften eier fullt ut. En pris som oppgis før arbeidet starter, og et omfang begge parter kan peke på. En representant som bor i markedet hun eller han betjener, som svarer på telefonen, og som får betalt når kunden får det hun eller han har betalt for. Hver representant vi ansetter i et annet land er én by til der pengene blir hjemme i stedet for å forsvinne.",
  missionNote: "Vi sier det rett fram og vi sier det sant — og uten navn. Denne siden angriper ingen milliardærer eller konkurrenter personlig, for argumentet trenger det ikke: lokale bedrifter beholder det de tjener, en representant som snakker sant får salg, og et nettsted man eier er mer verdt enn en oppføring man leier.",

  marketsLabel: "Der vi ansetter",
  marketsTitle: "Ett Forge Mode, mange inngangsdører.",
  marketsBody: "Søk på ditt eget språk og velg ditt marked. Landsnavnene nedenfor vises på språket du valgte. Hvis landet ditt ikke er oppført, velger du «Hvor som helst ellers — verdensomspennende»; vi vil likevel høre fra deg.",
  marketsOpen: "Åpne markeder",
  anywhereElse: "Hvor som helst ellers — verdensomspennende",

  compLabel: "Eierbekreftet betalingsmodell",
  compTitle: "Provisjon, sagt rett ut.",
  compOneTitle: "Salg med én representant: 25 %.",
  compOneBody: "For eksempel gir et salg på 500 $ 125 $ i provisjon.",
  compTeamTitle: "Team-salg: 45 % totalt.",
  compTeamBody: "Delt likt mellom to representanter: 22,5 % av salget til hver. Et team-salg på 500 $ gir 112,50 $ per representant.",
  compAddonTitle: "Tilleggs-salg: 25 %.",
  compAddonBody: "Provisjonen beregnes av registrert salgsbeløp.",
  compNote: "Køen kan bare registrere et team-salg når den andre personen har en aktiv representantkonto. Begge representantspesifikke andeler vises i provisjonsregistrene deres; eieren merker salget som betalt etter at utbetalingene er bekreftet. Et registrert salg er ventende — ikke bevis på at kunden eller representanten har fått penger.",
  compCurrency: "Salgsbeløp og provisjoner registreres i amerikanske dollar. Hvordan du blir betalt lokalt — metode, valuta og tidspunkt — bekreftes med deg før et eventuelt tilbud.",

  ownershipLabel: "Langsiktig eiertilbud",
  ownershipBody: "Eierens uttalte tilbud er at hver av de første fem salgsrepresentantene som fullfører fem år hos Forge Mode får en eierandel på 10 %. Den enkelte tildelingen og tjenestevilkårene må nedfelles i en signert eieravtale; denne søknaden utsteder ingen andeler.",

  termsLabel: "Før du takker ja til et tilbud",
  termsTitle: "Vi bekrefter arbeidsvilkårene med deg.",
  termsBody: "Distrikt, ansettelses- eller oppdragsform, arbeidstid, vilkår for grunnlønn (hvis noen), kjøregodtgjørelse, opplæring og utstyr er ikke spesifisert på denne siden. Vi tar dem direkte med deg før du bestemmer deg. Ingen goder, bil eller betalt prøveperiode loves her.",
  termsWorkAuth: "Du må ha lovlig rett til å arbeide der du bor. Forge Mode sponser ikke visum eller arbeidstillatelser på dette stadiet, og vi vil aldri be deg betale for opplæring, kundeemner eller utstyr.",
  callPrompt: "Spørsmål før du søker? Ring eller send melding til ansettelseskontakten.",
  contactLabel: "Ansettelseskontakt",

  applyLabel: "Søknad på to minutter",
  applyTitle: "Fortell oss litt om deg selv.",
  applyBody: "Opplysningene dine går til Forge Modes private søkerkø. Vi viser kun vellykket dersom serveren bekrefter mottak.",
  privacyNote: "Slik brukes opplysningene dine: søknaden havner i eierens private søkerkø på Forge Modes egen server i Louisiana, USA, og brukes bare til å vurdere søknaden din. Den selges ikke, deles ikke med andre selskaper, og skjemaet utfører ingen bakgrunnssjekk. Vil du at den skal slettes, skriver du til ansettelseskontakten.",
  formAria: "Søknad som salgsrepresentant",
  languageSwitch: "Språk",
  fName: "Fullt navn",
  fEmail: "E-postadresse",
  fPhone: "Telefon (valgfritt)",
  fExperience: "Salgserfaring",
  fChoose: "Velg ett alternativ",
  expNone: "Ingen ennå",
  expSome: "Litt",
  expExperienced: "Erfaren",
  fMarket: "Hvor vil du selge?",
  fMarketChoose: "Velg ditt marked",
  fLocation: "Sted og land (valgfritt)",
  fLanguage: "Foretrukket språk for kontakt",
  fAvailability: "Når kan du starte?",
  fWhy: "Hvorfor er du interessert?",
  fWorkAuth: "Jeg bekrefter at jeg har lovlig rett til å arbeide der jeg bor.",
  submit: "Send søknad",
  submitting: "Sendes sikkert…",
  successTitle: "Søknad mottatt, {name}.",
  successCodeLead: "Din private søknadskode er",
  successKeep: "Hold den for deg selv. Bruk den for å gå videre til søkerintaket.",
  continueIntake: "Fortsett til intaket",
  done: "Ferdig",
  errName: "Skriv inn navnet ditt slik at vi kan identifisere søknaden.",
  errEmail: "Skriv inn en gyldig e-postadresse.",
  errMarket: "Velg markedet du vil selge i.",
  errWorkAuth: "Bekreft at du har lovlig rett til å arbeide der du bor.",
  errRate: "Vi har mottatt flere søknader fra denne tilkoblingen. Prøv igjen senere eller ring oss.",
  errGeneric: "Vi kunne ikke sende denne søknaden. Prøv igjen eller ring ansettelseskontakten.",
  errUnavailable: "Søknadstjenesten er utilgjengelig, så søknaden din ble ikke sendt. Prøv igjen senere eller ring ansettelseskontakten.",
  errInvalidMarket: "Det markedet står ikke på listen vår. Velg ett av markedene som vises.",
  errInvalidLanguage: "Det språket støttes ikke ennå. Velg et annet eller søk på engelsk.",
};

/* ── Dansk ───────────────────────────────────────────────────────────── */
const DA: HiringCopy = {
  badge: "Forge Mode · Vi ansætter over hele verden",
  titleLead: "Salgsrepræsentant",
  titleAccent: "— byg med os, uanset hvor du er.",
  lede: "Vi ansætter salgsrepræsentanter i hvert marked, vi kan nå: Kina, Brasilien, Skandinavien og overalt derimellem. Hjælp lokale virksomheder med at forstå deres muligheder for et website og aftal klar scope, pris og tidsplan, før et projekt begynder. Arbejdet handler om ærlige samtaler og nyttig opfølgning — aldrig om at love funktioner eller resultater, vi ikke kan levere.",

  missionLabel: "Derfor ansætter vi overalt",
  missionTitle: "Tag pengene tilbage fra grådigheden.",
  missionP1: "De største spillere byggede ikke det lokale erhvervsliv op — de opkrævede regningen for det. Annoncer, der holder op med at virke den måned, du holder op med at betale. En listing, du lejer af dem, der også sælger dine kunder. Et website, du aldrig ejer, på en platform, der hæver prisen, når du mindst kan betale den. Bagefter så de butiksvinduerne slukke og kaldte det markedet. Det var ikke markedet. Det var en overførsel.",
  missionP2: "Forge Mode er modtrækket. Et website, virksomheden ejer fuldt ud. En pris, der oplyses, før arbejdet går i gang, og en scope, begge parter kan pege på. En repræsentant, der bor i det marked, hun eller han betjener, som svarer på telefonen, og som får betaling, når kunden får det, hun eller han har betalt for. Hver repræsentant, vi ansætter i et andet land, er endnu en by, hvor pengene bliver hjemme i stedet for at forsvinde.",
  missionNote: "Vi siger det ligeud, og vi siger det sandt — og uden navne. Denne side angriber ingen milliardærer eller konkurrenter personligt, for argumentet har ikke brug for det: lokale virksomheder beholder det, de tjener, en repræsentant, der taler sandt, lukker aftaler, og et website, man ejer, er mere værd end en listing, man lejer.",

  marketsLabel: "Hvor vi ansætter",
  marketsTitle: "Ét Forge Mode, mange indgangsdøre.",
  marketsBody: "Søg på dit eget sprog og vælg dit marked. Landenavnene nedenfor vises på det sprog, du har valgt. Hvis dit land ikke er på listen, skal du vælge ”Alle andre steder — verdensomspændende”; vi vil stadig gerne høre fra dig.",
  marketsOpen: "Åbne markeder",
  anywhereElse: "Alle andre steder — verdensomspændende",

  compLabel: "Ejerbekræftet betalingsmodel",
  compTitle: "Provision, sagt rent ud.",
  compOneTitle: "Salg med én repræsentant: 25 %.",
  compOneBody: "For eksempel giver et salg på 500 $ 125 $ i provision.",
  compTeamTitle: "Team-salg: 45 % i alt.",
  compTeamBody: "Delt ligeligt mellem to repræsentanter: 22,5 % af salget til hver. Et team-salg på 500 $ giver 112,50 $ pr. repræsentant.",
  compAddonTitle: "Tilægssalg: 25 %.",
  compAddonBody: "Provisionen beregnes af det registrerede salgsbeløb.",
  compNote: "Køen kan kun registrere et team-salg, når den anden person har en aktiv repræsentantkonto. Begge repræsentantspecifikke andele vises i deres provisionsregistre; ejeren markerer salget som betalt, efter at udbetalingerne er bekræftet. Et registreret salg er afventende — ikke bevis for, at kunden eller repræsentanten har modtaget penge.",
  compCurrency: "Salgsbeløb og provisioner registreres i amerikanske dollar. Hvordan du bliver betalt lokalt — metode, valuta og tidspunkt — bekræftes med dig, før et tilbud gives.",

  ownershipLabel: "Langsigtet ejertilbud",
  ownershipBody: "Ejerens erklærede tilbud er, at hver af de første fem salgsrepræsentanter, der gennemfører fem år hos Forge Mode, modtager en ejerandel på 10 %. Den enkelte tildeling og tjenestevilkårene skal nedfældes i en underskrevet ejeraftale; denne ansøgning udsteder ingen andele.",

  termsLabel: "Før du takker ja til et tilbud",
  termsTitle: "Vi bekræfter ansættelsesvilkårene med dig.",
  termsBody: "Distrikt, ansættelses- eller konsulentform, arbejdstid, vilkår for grundløn (hvis nogen), kørselsgodtgørelse, oplæring og udstyr er ikke angivet på denne side. Vi tager dem direkte med dig, før du beslutter dig. Ingen goder, bil eller betalt prøveperiode loves her.",
  termsWorkAuth: "Du skal have lovlig ret til at arbejde, hvor du bor. Forge Mode sponsorerer ikke visa eller arbejdstilladelser på nuværende tidspunkt, og vi vil aldrig bede dig betale for oplæring, kundeemner eller udstyr.",
  callPrompt: "Spørgsmål, før du søger? Ring eller skriv til ansættelseskontakten.",
  contactLabel: "Ansættelseskontakt",

  applyLabel: "Ansøgning på to minutter",
  applyTitle: "Fortæl os lidt om dig selv.",
  applyBody: "Dine oplysninger går til Forge Modes private ansøgerkø. Vi viser kun succes, hvis serveren bekræfter modtagelsen.",
  privacyNote: "Sådan bruges dine oplysninger: ansøgningen ender i ejerens private ansøgerkø på Forge Modes egen server i Louisiana, USA, og bruges kun til at vurdere din ansøgning. Den sælges ikke, deles ikke med andre virksomheder, og formularen laver ingen baggrundskontrol. Hvis den skal slettes, skriver du til ansættelseskontakten.",
  formAria: "Ansøgning som salgsrepræsentant",
  languageSwitch: "Sprog",
  fName: "Fulde navn",
  fEmail: "E-mailadresse",
  fPhone: "Telefon (valgfrit)",
  fExperience: "Salgserfaring",
  fChoose: "Vælg en mulighed",
  expNone: "Ingen endnu",
  expSome: "Noget",
  expExperienced: "Erfaren",
  fMarket: "Hvor vil du sælge?",
  fMarketChoose: "Vælg dit marked",
  fLocation: "By og land (valgfrit)",
  fLanguage: "Foretrukket sprog ved kontakt",
  fAvailability: "Hvornår kan du starte?",
  fWhy: "Hvorfor er du interesseret?",
  fWorkAuth: "Jeg bekræfter, at jeg har lovlig ret til at arbejde, hvor jeg bor.",
  submit: "Send ansøgning",
  submitting: "Sendes sikkert…",
  successTitle: "Ansøgning modtaget, {name}.",
  successCodeLead: "Din private ansøgningskode er",
  successKeep: "Hold den for dig selv. Brug den til at fortsætte til ansøgerintaket.",
  continueIntake: "Fortsæt til intaket",
  done: "Færdig",
  errName: "Indtast dit navn, så vi kan identificere din ansøgning.",
  errEmail: "Indtast en gyldig e-mailadresse.",
  errMarket: "Vælg det marked, du vil sælge i.",
  errWorkAuth: "Bekræft, at du har lovlig ret til at arbejde, hvor du bor.",
  errRate: "Vi har modtaget flere ansøgninger fra denne forbindelse. Prøv igen senere, eller ring til os.",
  errGeneric: "Vi kunne ikke sende denne ansøgning. Prøv igen, eller ring til ansættelseskontakten.",
  errUnavailable: "Ansøgningstjenesten er utilgængelig, så din ansøgning blev ikke sendt. Prøv igen senere, eller ring til ansættelseskontakten.",
  errInvalidMarket: "Det marked er ikke på vores liste. Vælg et af de viste markeder.",
  errInvalidLanguage: "Det sprog understøttes ikke endnu. Vælg et andet, eller søg på engelsk.",
};

/* ── العربية ─────────────────────────────────────────────────────────── */
const AR: HiringCopy = {
  badge: "Forge Mode · نوظّف الآن في كل العالم",
  titleLead: "مندوب مبيعات",
  titleAccent: "— ابْنِ معنا، من أي مكان.",
  lede: "نوظّف مندوبي مبيعات في كل سوق نستطيع الوصول إليه: الصين والبرازيل وإسكندنافيا وكل ما بينها. ساعد الشركات المحلية على فهم خيارات مواقعها الإلكترونية والاتفاق على نطاق عمل وسعر وجدول زمني واضح قبل بدء أي مشروع. العمل يقوم على حوار صادق ومتابعة نافعة، لا على وعود بمزايا أو نتائج لا نستطيع تحقيقها.",

  missionLabel: "لماذا نوظّف في كل مكان",
  missionTitle: "لنستعيد المال من الجشع.",
  missionP1: "أكبر اللاعبين لم يبنوا الأعمال المحلية — بل قبضوا فاتورتها. إعلانات تتوقف عن العمل في الشهر الذي تتوقف فيه عن الدفع. قائمة تستأجرها ممن يبيعون عملاءك أيضًا. موقع إلكتروني لا تملكه أبدًا، على منصة ترفع السعر حين تكون أقل قدرة على الدفع. ثم شاهدوا الواجهات تُطفأ وسمّوا ذلك السوق. لم يكن السوق. كان نقلًا للمال.",
  missionP2: "Forge Mode هي الحركة المضادة. موقع تملكه الشركة ملكية كاملة. سعر مُعلن قبل بدء العمل، ونطاق يستطيع الطرفان الإشارة إليه. مندوب يعيش في السوق الذي يخدمه، ويردّ على الهاتف، ويقبض حين يستلم العميل ما دفع ثمنه. كل مندوب نوظّفه في بلد آخر هو مدينة إضافية يبقى فيها المال في وطنه بدل أن يغادره.",
  missionNote: "نقولها بصراحة ونقولها بصدق — وبدون أسماء. هذه الصفحة لا تهاجم مليارديرات أو منافسين بأشخاصهم، لأن الحجة لا تحتاج إلى ذلك: أن تحتفظ الشركات المحلية بما تكسبه، وأن المندوب الصادق يُغلق الصفقات، وأن موقعًا تملكه أثمن من قائمة تستأجرها.",

  marketsLabel: "أين نوظّف",
  marketsTitle: "Forge Mode واحدة، وأبواب كثيرة.",
  marketsBody: "قدّم طلبك بلغتك واختر سوقك. تظهر أسماء الدول أدناه باللغة التي اخترتها. إذا لم تكن دولتك مدرجة، فاختر «في أي مكان آخر — عالميًا»؛ فما زلنا نرغب في سماعك.",
  marketsOpen: "الأسواق المفتوحة",
  anywhereElse: "في أي مكان آخر — عالميًا",

  compLabel: "خطة أجر مؤكَّدة من المالك",
  compTitle: "العمولة، موضَّحة ببساطة.",
  compOneTitle: "بيعة لمندوب واحد: 25%.",
  compOneBody: "مثلًا: بيعة بقيمة 500 دولار تدفع عمولة 125 دولارًا.",
  compTeamTitle: "بيعة جماعية: 45% إجمالًا.",
  compTeamBody: "تُقسَّم بالتساوي بين مندوبين: 22.5% من البيعة لكل منهما. البيعة الجماعية بقيمة 500 دولار تعني 112.50 دولارًا لكل مندوب.",
  compAddonTitle: "بيعة إضافة: 25%.",
  compAddonBody: "تُحسب العمولة على مبلغ البيعة المسجَّل.",
  compNote: "لا يسجّل النظام بيعة جماعية إلا إذا كان للشخص الثاني حساب مندوب مبيعات نشط. تظهر حصتا المندوبين في سِجلَّي عمولاتهما، ويضع المالك علامة «مدفوعة» على البيعة بعد التأكد من التحويلات. البيعة المسجَّلة معلَّقة، وليست دليلًا على دفع العميل أو استلام المندوب.",
  compCurrency: "تُسجَّل مبالغ البيعات والعمولات بالدولار الأمريكي. أما طريقة الدفع محليًا — الوسيلة والعملة والتوقيت — فتُؤكَّد معك قبل أي عرض.",

  ownershipLabel: "عرض ملكية طويل الأجل",
  ownershipBody: "العرض المُعلَن من المالك هو أن يحصل كل واحد من أول خمسة مندوبي مبيعات يُكملون خمس سنوات مع Forge Mode على حصة ملكية قدرها 10%. يجب توثيق المنحة الفردية وشروط الخدمة في اتفاقية ملكية موقَّعة؛ ولا يُصدر هذا الطلب أي حصص.",

  termsLabel: "قبل قبول أي عرض",
  termsTitle: "سنؤكد شروط العمل معك.",
  termsBody: "لم تُحدَّد في هذه الصفحة المنطقة الجغرافية، ولا صيغة التوظيف أو التعاقد، ولا جدول العمل، ولا شروط الأجر الأساسي (إن وُجد)، ولا بدلات التنقل، ولا التدريب، ولا المعدات. سنتحدث عنها مباشرة قبل أن تقرر الانضمام. لا تُوعَد هنا أي مزايا أو سيارة أو فترة تجربة مدفوعة.",
  termsWorkAuth: "يجب أن تكون مؤهلًا قانونيًا للعمل في بلد إقامتك. لا ترعى Forge Mode التأشيرات أو تصاريح العمل في هذه المرحلة، ولن نطلب منك أبدًا الدفع مقابل التدريب أو جهات الاتصال أو المعدات.",
  callPrompt: "لديك أسئلة قبل التقديم؟ اتصل أو راسل مسؤول التوظيف.",
  contactLabel: "جهة التوظيف",

  applyLabel: "طلب توظيف في دقيقتين",
  applyTitle: "أخبرنا قليلًا عن نفسك.",
  applyBody: "تذهب معلوماتك إلى قائمة المتقدمين الخاصة بـ Forge Mode. لا نُظهر النجاح إلا إذا أكد الخادم الاستلام.",
  privacyNote: "كيف تُستخدم بياناتك: يذهب هذا الطلب إلى قائمة المتقدمين الخاصة بالمالك على خادم Forge Mode في لويزيانا بالولايات المتحدة، ويُستخدم فقط للنظر في ترشحك. لا يُباع ولا يُشارك مع شركات أخرى، ولا تُجري هذه الاستمارة أي تحقق من الخلفية. إذا أردت حذفه، راسل جهة التوظيف وسيُحذف.",
  formAria: "طلب توظيف مندوب مبيعات",
  languageSwitch: "اللغة",
  fName: "الاسم الكامل",
  fEmail: "البريد الإلكتروني",
  fPhone: "الهاتف (اختياري)",
  fExperience: "الخبرة في المبيعات",
  fChoose: "اختر واحدة",
  expNone: "لا شيء بعد",
  expSome: "بعض الخبرة",
  expExperienced: "خبرة جيدة",
  fMarket: "أين تريد أن تبيع؟",
  fMarketChoose: "اختر سوقك",
  fLocation: "المدينة والدولة (اختياري)",
  fLanguage: "اللغة المفضلة للتواصل",
  fAvailability: "متى تستطيع البدء؟",
  fWhy: "لماذا أنت مهتم؟",
  fWorkAuth: "أؤكد أنني مؤهل قانونيًا للعمل في بلد إقامتي.",
  submit: "إرسال الطلب",
  submitting: "جارٍ الإرسال بأمان…",
  successTitle: "تم استلام الطلب يا {name}.",
  successCodeLead: "رمز طلبك الخاص هو",
  successKeep: "احتفظ به سرًا. استخدمه للمتابعة إلى استقبال المتقدمين.",
  continueIntake: "المتابعة إلى الاستقبال",
  done: "تم",
  errName: "أدخل اسمك حتى نتمكن من تحديد طلبك.",
  errEmail: "أدخل بريدًا إلكترونيًا صالحًا.",
  errMarket: "اختر السوق الذي تريد البيع فيه.",
  errWorkAuth: "يرجى تأكيد أنك مؤهل قانونيًا للعمل في بلد إقامتك.",
  errRate: "استلمنا عدة طلبات من هذا الاتصال. حاول لاحقًا أو اتصل بنا.",
  errGeneric: "لم نتمكن من إرسال هذا الطلب. حاول مرة أخرى أو اتصل بجهة التوظيف.",
  errUnavailable: "خدمة الطلبات غير متاحة، لذا لم يُرسَل طلبك. حاول لاحقًا أو اتصل بجهة التوظيف.",
  errInvalidMarket: "هذا السوق غير مدرج في قائمتنا. اختر أحد الأسواق المعروضة.",
  errInvalidLanguage: "هذه اللغة غير مدعومة بعد. اختر لغة أخرى أو قدّم طلبك بالإنجليزية.",
};

/* ── हिन्दी ────────────────────────────────────────────────────────────── */
const HI: HiringCopy = {
  badge: "Forge Mode · अब दुनिया भर में भर्ती",
  titleLead: "सेल्स प्रतिनिधि",
  titleAccent: "— हमारे साथ बनाइए, कहीं से भी।",
  lede: "हम हर उस बाज़ार में सेल्स प्रतिनिधि भर्ती कर रहे हैं जहाँ तक हम पहुँच सकते हैं: चीन, ब्राज़ील, स्कैंडिनेविया और बीच के हर इलाक़े में। स्थानीय व्यवसायों को उनकी वेबसाइट के विकल्प समझने में मदद कीजिए और कोई प्रोजेक्ट शुरू होने से पहले दायरा, क़ीमत और समय साफ़ तय कीजिए। यह काम ईमानदार बातचीत और भरोसेमंद फ़ॉलो-अप है — कभी उन सुविधाओं या नतीजों का वादा नहीं जो हम पूरे नहीं कर सकते।",

  missionLabel: "हम हर जगह भर्ती क्यों कर रहे हैं",
  missionTitle: "लालच से पैसा वापस लेते हैं।",
  missionP1: "सबसे बड़े खिलाड़ियों ने स्थानीय व्यवसाय खड़ा नहीं किया — उन्होंने उसका बिल काटा। विज्ञापन, जिस महीने आप देना बंद करते हैं उसी महीने काम करना बंद कर देते हैं। ऐसी लिस्टिंग जिसे आप उन्हीं से किराए पर लेते हैं जो आपके ग्राहक भी बेचते हैं। एक ऐसी वेबसाइट जिसके आप कभी मालिक नहीं बनते, एक ऐसे प्लेटफ़ॉर्म पर जो क़ीमत तब बढ़ा देता है जब आप उसे चुकाने की सबसे कम स्थिति में होते हैं। फिर उन्होंने दुकानों की बत्तियाँ बुझते देखीं और उसे बाज़ार कह दिया। वह बाज़ार नहीं था। वह पैसा खिसकाना था।",
  missionP2: "Forge Mode उसका जवाब है। ऐसी वेबसाइट जिसके व्यवसाय पूरी तरह मालिक हों। काम शुरू होने से पहले बताया गया दाम, और एक ऐसा दायरा जिसे दोनों पक्ष दिखा सकें। ऐसा प्रतिनिधि जो उसी बाज़ार में रहता हो जिसे वह सेवा देता है, जो फ़ोन उठाता है, और जिसे भुगतान तब मिलता है जब ग्राहक को वह मिलता है जिसके लिए उसने पैसे दिए। हर दूसरे देश में हम जिस प्रतिनिधि को भर्ती करते हैं, वह एक और शहर है जहाँ पैसा घर पर रहता है, बजाय बाहर जाने के।",
  missionNote: "हम सीधी बात कहते हैं और सच कहते हैं — और नाम लिए बिना। यह पेज किसी अरबपति या प्रतिस्पर्धी पर व्यक्तिगत हमला नहीं करता, क्योंकि दलील को उसकी ज़रूरत नहीं: स्थानीय व्यवसाय अपना कमाया हुआ अपने पास रखें, सच बोलने वाला प्रतिनिधि सौदे बंद करता है, और अपनी वेबसाइट किराए की लिस्टिंग से ज़्यादा कीमती है।",

  marketsLabel: "हम कहाँ भर्ती कर रहे हैं",
  marketsTitle: "एक Forge Mode, कई दरवाज़े।",
  marketsBody: "अपनी भाषा में आवेदन कीजिए और अपना बाज़ार चुनिए। नीचे देशों के नाम आपकी चुनी हुई भाषा में दिखते हैं। अगर आपका देश सूची में नहीं है तो “कहीं और — विश्वव्यापी” चुनिए; हम फिर भी आपसे सुनना चाहेंगे।",
  marketsOpen: "खुले बाज़ार",
  anywhereElse: "कहीं और — विश्वव्यापी",

  compLabel: "मालिक द्वारा पुष्टि किया गया भुगतान ढाँचा",
  compTitle: "कमीशन, साफ़ शब्दों में।",
  compOneTitle: "एक प्रतिनिधि की बिक्री: 25%।",
  compOneBody: "उदाहरण के लिए, $500 की बिक्री पर $125 कमीशन मिलता है।",
  compTeamTitle: "टीम बिक्री: कुल 45%।",
  compTeamBody: "दो प्रतिनिधियों में बराबर बँटता है: हर एक को बिक्री का 22.5%। $500 की टीम बिक्री पर हर प्रतिनिधि को $112.50।",
  compAddonTitle: "एड-ऑन बिक्री: 25%।",
  compAddonBody: "कमीशन दर्ज की गई बिक्री राशि पर गिना जाता है।",
  compNote: "क़तार में टीम बिक्री तभी दर्ज हो सकती है जब दूसरे व्यक्ति का सेल्स-प्रतिनिधि खाता सक्रिय हो। दोनों प्रतिनिधियों का अपना-अपना हिस्सा उनके कमीशन खातों में दिखता है; भुगतान की पुष्टि के बाद मालिक बिक्री को भुगतान-प्राप्त चिह्नित करता है। दर्ज बिक्री लंबित है — इसका मतलब यह नहीं कि ग्राहक का भुगतान या प्रतिनिधि का कमीशन मिल चुका है।",
  compCurrency: "बिक्री राशि और कमीशन अमेरिकी डॉलर में दर्ज होते हैं। स्थानीय भुगतान कैसे होगा — माध्यम, मुद्रा और समय — किसी भी प्रस्ताव से पहले आपसे तय किया जाएगा।",

  ownershipLabel: "दीर्घकालिक मालिकाना प्रस्ताव",
  ownershipBody: "मालिक का घोषित प्रस्ताव है कि Forge Mode के साथ पाँच साल पूरे करने वाले पहले पाँच सेल्स प्रतिनिधियों में से हर एक को 10% मालिकाना हिस्सा मिलेगा। व्यक्तिगत आवंटन और सेवा शर्तें एक हस्ताक्षरित मालिकाना अनुबंध में दर्ज होनी चाहिए; इस आवेदन से कोई इक्विटी जारी नहीं होती।",

  termsLabel: "प्रस्ताव स्वीकार करने से पहले",
  termsTitle: "हम नौकरी की शर्तें आपसे तय करेंगे।",
  termsBody: "क्षेत्र, रोज़गार या ठेका व्यवस्था, कार्य समय, आधार वेतन की शर्तें (यदि कोई हों), यात्रा भत्ता, प्रशिक्षण और उपकरण इस पेज पर निर्दिष्ट नहीं किए गए हैं। आप जुड़ने का फ़ैसला करें, उससे पहले हम इन पर सीधे बात करेंगे। यहाँ कोई लाभ, वाहन या सशुल्क ट्रायल का वादा नहीं है।",
  termsWorkAuth: "आपको वहाँ काम करने के लिए क़ानूनी रूप से पात्र होना चाहिए जहाँ आप रहते हैं। Forge Mode इस चरण में वीज़ा या कार्य अनुमति प्रायोजित नहीं करता, और हम कभी प्रशिक्षण, संपर्क-सूचियाँ या उपकरण के लिए आपसे पैसा नहीं माँगेंगे।",
  callPrompt: "आवेदन से पहले सवाल? भर्ती संपर्क को कॉल या संदेश भेजिए।",
  contactLabel: "भर्ती संपर्क",

  applyLabel: "दो मिनट का आवेदन",
  applyTitle: "अपने बारे में थोड़ा बताइए।",
  applyBody: "आपकी जानकारी Forge Mode की निजी आवेदक क़तार में जाती है। हम सफलता तभी दिखाते हैं जब सर्वर प्राप्त होने की पुष्टि करे।",
  privacyNote: "आपकी जानकारी का उपयोग: यह आवेदन Forge Mode के अपने सर्वर (लुइसियाना, अमेरिका) पर मालिक की निजी आवेदक क़तार में जाता है और केवल आपके चयन पर विचार करने के लिए इस्तेमाल होता है। इसे न बेचा जाता है, न किसी दूसरी कंपनी को दिया जाता है, और इस फ़ॉर्म से कोई पृष्ठभूमि जाँच नहीं होती। हटवाना चाहें तो भर्ती संपर्क से लिखिए, इसे हटा दिया जाएगा।",
  formAria: "सेल्स प्रतिनिधि आवेदन",
  languageSwitch: "भाषा",
  fName: "पूरा नाम",
  fEmail: "ईमेल पता",
  fPhone: "फ़ोन (वैकल्पिक)",
  fExperience: "बिक्री का अनुभव",
  fChoose: "एक चुनिए",
  expNone: "अभी नहीं",
  expSome: "कुछ",
  expExperienced: "अनुभवी",
  fMarket: "आप कहाँ बेचना चाहते हैं?",
  fMarketChoose: "अपना बाज़ार चुनिए",
  fLocation: "शहर और देश (वैकल्पिक)",
  fLanguage: "संपर्क के लिए पसंदीदा भाषा",
  fAvailability: "आप कब शुरू कर सकते हैं?",
  fWhy: "आप क्यों रुचि रखते हैं?",
  fWorkAuth: "मैं पुष्टि करता/करती हूँ कि मैं वहाँ काम करने के लिए क़ानूनी रूप से पात्र हूँ जहाँ मैं रहता/रहती हूँ।",
  submit: "आवेदन भेजिए",
  submitting: "सुरक्षित रूप से भेजा जा रहा है…",
  successTitle: "आवेदन प्राप्त हुआ, {name}।",
  successCodeLead: "आपका निजी आवेदन कोड है",
  successKeep: "इसे निजी रखिए। इसी कोड से आप आवेदक प्रवेश (इंटेक) की ओर आगे बढ़ते हैं।",
  continueIntake: "इंटेक पर जारी रखें",
  done: "पूरा",
  errName: "अपना नाम दर्ज कीजिए ताकि हम आपके आवेदन की पहचान कर सकें।",
  errEmail: "मान्य ईमेल पता दर्ज कीजिए।",
  errMarket: "वह बाज़ार चुनिए जहाँ आप बेचना चाहते हैं।",
  errWorkAuth: "कृपया पुष्टि कीजिए कि आप वहाँ काम करने के लिए क़ानूनी रूप से पात्र हैं जहाँ आप रहते हैं।",
  errRate: "इस कनेक्शन से कई आवेदन मिल चुके हैं। कृपया बाद में कोशिश कीजिए या हमें कॉल कीजिए।",
  errGeneric: "हम यह आवेदन नहीं भेज सके। दोबारा कोशिश कीजिए या भर्ती संपर्क को कॉल कीजिए।",
  errUnavailable: "आवेदन सेवा उपलब्ध नहीं है, इसलिए आपका आवेदन नहीं भेजा गया। बाद में कोशिश कीजिए या भर्ती संपर्क को कॉल कीजिए।",
  errInvalidMarket: "वह बाज़ार हमारी सूची में नहीं है। कृपया दिखाए गए बाज़ारों में से एक चुनिए।",
  errInvalidLanguage: "वह भाषा अभी समर्थित नहीं है। कृपया दूसरी चुनिए या अंग्रेज़ी में आवेदन कीजिए।",
};

/* ── 简体中文 ────────────────────────────────────────────────────────── */
const ZH_CN: HiringCopy = {
  badge: "Forge Mode · 现于全球招聘",
  titleLead: "销售代表",
  titleAccent: "——与我们一起打造，无论身在何处。",
  lede: "我们正在能触及的每一个市场招聘销售代表：中国、巴西、斯堪的纳维亚，以及其间的所有地方。帮助本地商家了解他们的网站选择，并在项目开始前就范围、价格和时间达成清晰一致。这份工作是坦诚沟通与可靠跟进——绝不承诺我们无法交付的功能或结果。",

  missionLabel: "我们为何在全球招聘",
  missionTitle: "把钱从贪婪手里拿回来。",
  missionP1: "最大的那些公司并没有建立本地商业——他们只是在向它收费。广告在你停止付费的那个月就停止起作用。名录，你要从那些同时也在贩卖你的客户的人手里租来。一个你永远不拥有的网站，托管在一个在你最付不起的时候涨价的平台上。然后他们看着一家家店面熄灯，把这叫作市场。那不是市场。那是一次转移。",
  missionP2: "Forge Mode 是反击。一个商家完全拥有的网站。一个在开工前就说清楚的价格，一个双方都能指认的范围。一位生活在自己所服务市场的代表，他会接电话，并且只有在客户拿到所付费用的成果时才拿到报酬。我们在另一个国家每招一位代表，就多一个把钱留在本地而不是流走的城镇。",
  missionNote: "我们把话说直，也把话说真——而且不点名。本页面不进行针对某位亿万富翁或竞争对手的人身攻击，因为这个主张不需要它：本地商家留住自己挣的钱，说真话的代表能成交，而自己拥有的网站比租来的名录更值钱。",

  marketsLabel: "我们在哪里招聘",
  marketsTitle: "一个 Forge Mode，许多入口。",
  marketsBody: "用你自己的语言提交申请，并选择你的市场。下面的国家名称会以你所选语言显示。如果你的国家没有列出，请选择“其他任何地区——全球”；我们仍然想听到你的消息。",
  marketsOpen: "开放市场",
  anywhereElse: "其他任何地区——全球",

  compLabel: "店主已确认的薪酬方案",
  compTitle: "佣金，说得明明白白。",
  compOneTitle: "单人成交：25%。",
  compOneBody: "例如，500 美元的成交支付 125 美元佣金。",
  compTeamTitle: "团队成交：合计 45%。",
  compTeamBody: "由两名代表平分：每人占成交额的 22.5%。500 美元的团队成交，每位代表 112.50 美元。",
  compAddonTitle: "附加项成交：25%。",
  compAddonBody: "佣金按记录的成交金额计算。",
  compNote: "只有当第二人拥有有效的销售代表账户时，队列才能记录团队成交。两名代表各自的份额都会显示在他们的佣金台账中；店主在确认付款后将该笔成交标记为已支付。已记录的成交处于待处理状态——并不证明客户已付款或代表已收到佣金。",
  compCurrency: "成交金额与佣金以美元记录。你在本地如何领取报酬——方式、货币和时间——会在任何录用通知之前与你确认。",

  ownershipLabel: "长期股权意向",
  ownershipBody: "店主的声明性意向是：前五位在 Forge Mode 服务满五年的销售代表，每人获得 10% 的所有权权益。具体的授予与服务条款必须写入已签署的所有权协议；本申请不发行任何股权。",

  termsLabel: "在接受录用通知之前",
  termsTitle: "我们会与你确认工作条款。",
  termsBody: "销售区域、雇佣或合作方式、工作时间、底薪条款（如有）、差旅里程、培训与设备，均未在本页面说明。在你决定是否加入之前，我们会直接与你讨论。此处不承诺任何福利、车辆或带薪试用。",
  termsWorkAuth: "你必须在居住地依法具有工作资格。现阶段 Forge Mode 不提供签证或工作许可担保，我们也绝不会要求你为培训、客户线索或设备付费。",
  callPrompt: "申请前有问题？请致电或联系招聘负责人。",
  contactLabel: "招聘负责人",

  applyLabel: "两分钟申请",
  applyTitle: "简单介绍一下你自己。",
  applyBody: "你的信息会进入 Forge Mode 的私有申请人队列。只有服务器确认收到，我们才会显示成功。",
  privacyNote: "我们如何使用你的信息：这份申请会进入店主在 Forge Mode 自有服务器（美国路易斯安那州）上的私有申请人队列，仅用于评估你的申请。它不会被出售，也不会分享给其他公司，本表单不进行背景调查。如需删除，请联系招聘负责人，我们会将其删除。",
  formAria: "销售代表申请",
  languageSwitch: "语言",
  fName: "全名",
  fEmail: "电子邮箱",
  fPhone: "电话（可选）",
  fExperience: "销售经验",
  fChoose: "请选择",
  expNone: "暂无经验",
  expSome: "有一些",
  expExperienced: "经验丰富",
  fMarket: "你想在哪里开展销售？",
  fMarketChoose: "选择你的市场",
  fLocation: "城市与国家（可选）",
  fLanguage: "希望联系时使用的语言",
  fAvailability: "你什么时候可以开始？",
  fWhy: "你为什么有兴趣？",
  fWorkAuth: "我确认我在居住地依法具有工作资格。",
  submit: "提交申请",
  submitting: "正在安全提交…",
  successTitle: "已收到申请，{name}。",
  successCodeLead: "你的私有申请码是",
  successKeep: "请妥善保管，勿外泄。用它继续进入申请人接待流程。",
  continueIntake: "继续进入接待流程",
  done: "完成",
  errName: "请填写你的姓名，以便我们识别你的申请。",
  errEmail: "请填写有效的电子邮箱。",
  errMarket: "请选择你想开展销售的市场。",
  errWorkAuth: "请确认你在居住地依法具有工作资格。",
  errRate: "我们从这个连接收到了多份申请。请稍后再试，或致电我们。",
  errGeneric: "我们无法提交这份申请。请重试，或致电招聘负责人。",
  errUnavailable: "申请服务暂不可用，因此你的申请未提交。请稍后重试或致电招聘负责人。",
  errInvalidMarket: "该市场不在我们的列表中。请从显示的市场中选择一个。",
  errInvalidLanguage: "暂不支持该语言。请选择其他语言，或用英文提交申请。",
};

/* ── 日本語 ──────────────────────────────────────────────────────────── */
const JA: HiringCopy = {
  badge: "Forge Mode · 世界全体で採用中",
  titleLead: "営業担当",
  titleAccent: "——どこからでも、私たちと一緒に作りましょう。",
  lede: "私たちは手の届くすべての市場で営業担当を採用しています：中国、ブラジル、スカンジナビア、そしてその間のあらゆる地域。地域の事業者がウェブサイトの選択肢を理解し、プロジェクトを始める前に範囲・価格・日程をはっきり合意できるよう手伝ってください。この仕事は誠実な対話と役立つフォローであり、提供できない機能や結果を約束することはありません。",

  missionLabel: "世界中で採用する理由",
  missionTitle: "強欲からお金を取り戻そう。",
  missionP1: "最大のプレイヤーは地域の商売を築いたのではなく、請求書を突きつけてきました。支払いを止めた月に効かなくなる広告。あなたの顧客を同時に売っている相手から借りる掲載枠。決して自分のものにならないウェブサイトを、いちばん払えないときに値上げするプラットフォームの上で。そしてショーウィンドウの灯りが消えていくのを見て、彼らはそれを市場と呼びました。市場ではありません。移転でした。",
  missionP2: "Forge Mode はその逆の手です。事業者が完全に所有するウェブサイト。作業の前に示される価格と、双方が指させる範囲。担当する市場に住み、電話に出て、顧客が支払ったものを受け取ったときに報酬を受け取る営業担当。別の国で一人採用するたびに、お金が出ていくのではなく地元に残る町が一つ増えます。",
  missionNote: "私たちは率直に、そして真実を語ります — しかも名指しはしません。このページは特定の億万長者や競合を個人攻撃しません。主張にそれは不要だからです：地域の事業者が稼いだお金を手元に残せること、真実を話す営業担当は成約できること、そして借りた掲載枠より所有するウェブサイトのほうが価値があることです。",

  marketsLabel: "採用している地域",
  marketsTitle: "Forge Mode は一つ、入口はたくさん。",
  marketsBody: "ご自身の言語で応募し、担当したい市場を選んでください。下記の国名は選択した言語で表示されます。お住まいの国が一覧にない場合は「その他の地域 — 世界全体」を選んでください。それでも応募をお待ちしています。",
  marketsOpen: "募集中の市場",
  anywhereElse: "その他の地域 — 世界全体",

  compLabel: "オーナー確認済みの報酬プラン",
  compTitle: "コミッションは、はっきりと。",
  compOneTitle: "単独の成約：25%。",
  compOneBody: "たとえば 500 ドルの成約で 125 ドルのコミッション。",
  compTeamTitle: "チーム成約：合計 45%。",
  compTeamBody: "2 名の営業担当で均等に分配し、それぞれ成約額の 22.5%。500 ドルのチーム成約なら一人 112.50 ドル。",
  compAddonTitle: "追加オプションの成約：25%。",
  compAddonBody: "コミッションは記録された成約金額から計算されます。",
  compNote: "チーム成約は、2 人目が有効な営業担当アカウントを持つ場合のみ記録できます。それぞれ本人の取り分は各自のコミッション台帳に表示され、オーナーが支払いを確認したうえで「支払済」にします。記録された成約は保留であり、顧客の支払いや担当への支給を証明するものではありません。",
  compCurrency: "成約金額とコミッションは米ドルで記録されます。現地での支払い方法・通貨・時期は、提示の前に本人と確認します。",

  ownershipLabel: "長期の持分オファー",
  ownershipBody: "オーナーが表明している意向は、Forge Mode で 5 年を勤め上げた最初の 5 名の営業担当それぞれに 10% の持分を与えるというものです。個別の付与と勤務条件は署名済みの持分契約に記録される必要があり、この応募によって持分が発行されることはありません。",

  termsLabel: "オファーを受ける前に",
  termsTitle: "雇用条件は本人と確認します。",
  termsBody: "担当エリア、雇用または業務委託の形態、勤務時間、基本給の条件（ある場合）、移動費、研修、機材は、このページでは指定されていません。参加を決める前に直接お話しします。ここで福利厚生・車両・有給のお試し期間を約束することはありません。",
  termsWorkAuth: "居住地で就労する法的資格が必要です。現時点で Forge Mode はビザや就労許可のスポンサーにはならず、研修・見込み客リスト・機材の費用を請求することも決してありません。",
  callPrompt: "応募前に質問がありますか？採用窓口へ電話またはメッセージをお送りください。",
  contactLabel: "採用窓口",

  applyLabel: "2 分で完了する応募",
  applyTitle: "あなたについて少し教えてください。",
  applyBody: "情報は Forge Mode の非公開の応募者キューに送られます。サーバーが受信を確認した場合のみ成功と表示します。",
  privacyNote: "あなたの情報の取り扱い：応募は Forge Mode 自身のサーバー（米国ルイジアナ州）にあるオーナー専用の応募者キューに送られ、選考のためだけに使われます。売却したり他社に提供したりすることはなく、このフォームによる身元調査も行いません。削除を希望される場合は採用窓口へご連絡ください。削除します。",
  formAria: "営業担当の応募",
  languageSwitch: "言語",
  fName: "氏名",
  fEmail: "メールアドレス",
  fPhone: "電話番号（任意）",
  fExperience: "営業経験",
  fChoose: "選択してください",
  expNone: "まだない",
  expSome: "少しある",
  expExperienced: "経験あり",
  fMarket: "どこで販売したいですか？",
  fMarketChoose: "市場を選択",
  fLocation: "都市と国（任意）",
  fLanguage: "連絡を希望する言語",
  fAvailability: "いつ開始できますか？",
  fWhy: "興味を持った理由",
  fWorkAuth: "私は居住地で就労する法的資格があることを確認します。",
  submit: "応募を送信",
  submitting: "安全に送信中…",
  successTitle: "応募を受け付けました、{name} さん。",
  successCodeLead: "非公開の応募コードは",
  successKeep: "他人に見せないでください。このコードで応募者受付へ進めます。",
  continueIntake: "受付へ進む",
  done: "完了",
  errName: "応募を識別できるよう氏名を入力してください。",
  errEmail: "有効なメールアドレスを入力してください。",
  errMarket: "販売したい市場を選択してください。",
  errWorkAuth: "居住地で就労する法的資格があることを確認してください。",
  errRate: "この接続から複数の応募を受信しました。しばらくしてから再試行するか、お電話ください。",
  errGeneric: "この応募を送信できませんでした。再試行するか、採用窓口へお電話ください。",
  errUnavailable: "応募サービスを利用できないため、応募は送信されませんでした。後ほど再試行するか、採用窓口へお電話ください。",
  errInvalidMarket: "その市場は一覧にありません。表示されている市場から選択してください。",
  errInvalidLanguage: "その言語はまだ対応していません。別の言語を選ぶか、英語でご応募ください。",
};

const OVERRIDES: Record<string, HiringCopy> = {
  es: ES,
  "pt-BR": PT_BR,
  fr: FR,
  de: DE,
  sv: SV,
  nb: NB,
  da: DA,
  ar: AR,
  hi: HI,
  "zh-CN": ZH_CN,
  ja: JA,
};

/** Every code the server will accept, in the order the switcher shows them. */
export const HIRING_LANGUAGE_CODES = HIRING_LANGUAGES.map((language) => language.code);
export const HIRING_MARKET_IDS = HIRING_MARKETS.map((market) => market.id);

/** Tolerate casing, underscores, and near-miss tags (pt-PT → pt-BR, zh → zh-CN). */
export function resolveHiringLanguage(requested?: string | null): HiringLanguage {
  const fallback = HIRING_LANGUAGES.find((language) => language.code === DEFAULT_HIRING_LANGUAGE) || HIRING_LANGUAGES[0];
  const raw = String(requested || "").trim();
  if (!raw) return fallback;
  const normalized = raw.replace(/_/g, "-");
  const exact = HIRING_LANGUAGES.find((language) => language.code.toLowerCase() === normalized.toLowerCase());
  if (exact) return exact;
  const base = normalized.split("-")[0].toLowerCase();
  const sameBase = HIRING_LANGUAGES.find((language) => language.code.split("-")[0].toLowerCase() === base);
  return sameBase || fallback;
}

export function hiringCopy(code?: string | null): HiringCopy {
  const resolved = resolveHiringLanguage(code);
  const override = OVERRIDES[resolved.code];
  return override ? { ...EN, ...override } : EN;
}

/* ── Country names in the applicant's own language ───────────────────── */
type RegionNamer = { of: (code: string) => string | undefined };
const RegionNamerCtor = (
  Intl as unknown as { DisplayNames?: new (locales: string[], options: { type: "region"; fallback?: string }) => RegionNamer }
).DisplayNames;

const regionNamerCache = new Map<string, RegionNamer | null>();
function regionNamer(htmlLang: string): RegionNamer | null {
  if (!RegionNamerCtor) return null;
  if (regionNamerCache.has(htmlLang)) return regionNamerCache.get(htmlLang) ?? null;
  let namer: RegionNamer | null = null;
  try {
    namer = new RegionNamerCtor([htmlLang, "en"], { type: "region", fallback: "code" });
  } catch {
    namer = null;
  }
  regionNamerCache.set(htmlLang, namer);
  return namer;
}

export function marketById(id: string): HiringMarket | undefined {
  return HIRING_MARKETS.find((market) => market.id === id);
}

/**
 * Market label in the selected language. Geographic names come from
 * Intl.DisplayNames; the catch-all market uses the locale's own wording.
 * Long groups collapse to three names plus a count so the picker stays legible.
 */
export function marketLabel(id: string, langCode: string): string {
  const market = marketById(id);
  if (!market) return "";
  const copy = hiringCopy(langCode);
  if (!market.countries.length) return copy.anywhereElse;
  const language = resolveHiringLanguage(langCode);
  const namer = regionNamer(language.htmlLang);
  const names = market.countries.map((country) => namer?.of(country) || country);
  if (names.length <= 3) return names.join(" · ");
  return `${names.slice(0, 3).join(" · ")} +${names.length - 3}`;
}

/** Every country in a market, spelled out in the selected language. */
export function marketCountries(id: string, langCode: string): string[] {
  const market = marketById(id);
  if (!market) return [];
  const language = resolveHiringLanguage(langCode);
  const namer = regionNamer(language.htmlLang);
  return market.countries.map((country) => namer?.of(country) || country);
}

/** The catch-all market id — kept here so the server and UI agree on it. */
export const WORLDWIDE_MARKET_ID = "anywhere-else";
