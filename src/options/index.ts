import { getSettings, saveSettings } from '../utils/storage'
import {
  ExtensionSettings, AIProvider, AI_PROVIDERS, ProviderConfig, ResponseLanguage, OutputStyle, UILanguage,
  DEFAULT_MODEL, DEFAULT_SETTINGS,
} from '../types/settings'
import { listTextModels, testConnection } from '../providers'
import { PROVIDER_META, Tier, ModelInfo, groupModels, pickTierModel, isTextModel, describeModel } from '../providers/catalog'
import { ModelListEntry } from '../providers/types'
import './options.css'

// ── Translations ──────────────────────────────────────────

const EN_TRANSLATIONS = {
  'page-title': 'Settings',
  'ui-language-label': 'UI Language',
  'github-section': 'GitHub',
  'github-token-label': 'Personal Access Token',
  'callout-text': 'Classic token recommended — Fine-grained tokens require org admin approval. Classic tokens work immediately.',
  'github-hint': 'Scope required:',
  'create-token-link': 'Create token →',
  'ai-section': 'AI Provider',
  'provider-label': 'Provider',
  'api-key-label': 'API Key',
  'model-label': 'Model',
  'output-section': 'Output',
  'style-label': 'Style',
  'summary-title': 'PR Description',
  'summary-desc': 'Overall description covering all commits and testing notes',
  'per-commit-title': 'Per-commit',
  'per-commit-desc': 'Explain what each commit does, one by one',
  'response-language-label': 'Output Language',
  'custom-instructions-label': 'Custom Instructions',
  'custom-instructions-hint': 'Prepended to every prompt. Enforce conventions, format, or review focus areas.',
  'custom-instructions-title-label': 'For Title',
  'custom-instructions-title-placeholder': 'e.g. Always prefix the title with the Jira ticket ID.',
  'custom-instructions-summary-label': 'For Description',
  'custom-instructions-summary-placeholder': 'e.g. Always flag missing tests. Focus on security implications.',
  'save-btn': 'Save settings',
  'save-success': 'Settings saved',
  'save-error': 'Failed to save',
  'test-conn-btn': 'Test Connection',
  'test-conn-testing': 'Testing…',
  'test-conn-success': 'Connected',
  'test-conn-no-key': 'Enter an API key first',
  'scan-btn': 'Scan',
  'scan-no-key': 'Enter an API key first',
  'scan-success': '{n} models found',
  'scan-error': 'Failed to fetch models',
  'model-no-match': 'No match — press Enter to use it as a custom model',
  'get-key-link': 'Get API key →',
  'provider-key-set': 'Key set',
  'provider-key-missing': 'No key',
  'provider-active': 'Active',
  'provider-set-active': 'Use this provider',
  'tier-fast': 'Fast',
  'tier-balanced': 'Balanced',
  'tier-best': 'Best',
  'badge-reasoning': 'Reasoning',
  'snapshots-show': 'Show {n} dated snapshots',
  'snapshots-hide': 'Hide dated snapshots',
  'snapshots-group': 'Dated snapshots',
  'model-default': 'Default: {model}',
  'model-warn-unlisted': 'Not in this key’s model list — it may be retired or unavailable.',
  'model-warn-unsupported': 'This model can’t generate text here (audio, image, embedding, or Responses-API-only).',
} as const

type TranslationKey = keyof typeof EN_TRANSLATIONS

const UI_LANGUAGE_OPTIONS: Array<{ value: UILanguage; label: string; locale: string }> = [
  { value: 'english', label: 'English', locale: 'en' },
  { value: 'traditional-chinese', label: '繁體中文', locale: 'zh-TW' },
  { value: 'simplified-chinese', label: '简体中文', locale: 'zh-CN' },
  { value: 'japanese', label: '日本語', locale: 'ja' },
  { value: 'korean', label: '한국어', locale: 'ko' },
  { value: 'spanish', label: 'Español', locale: 'es' },
  { value: 'portuguese', label: 'Português', locale: 'pt' },
  { value: 'french', label: 'Français', locale: 'fr' },
  { value: 'german', label: 'Deutsch', locale: 'de' },
  { value: 'italian', label: 'Italiano', locale: 'it' },
  { value: 'russian', label: 'Русский', locale: 'ru' },
  { value: 'thai', label: 'ไทย', locale: 'th' },
  { value: 'vietnamese', label: 'Tiếng Việt', locale: 'vi' },
  { value: 'indonesian', label: 'Bahasa Indonesia', locale: 'id' },
  { value: 'turkish', label: 'Türkçe', locale: 'tr' },
  { value: 'dutch', label: 'Nederlands', locale: 'nl' },
]

const TRANSLATIONS: Record<UILanguage, Record<TranslationKey, string>> = {
  english: EN_TRANSLATIONS,
  'traditional-chinese': {
    'page-title': '設定',
    'ui-language-label': '介面語言',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': '建議使用 Classic token — Fine-grained token 需要組織管理員審核，Classic token 可直接使用。',
    'github-hint': '需要的權限範圍：',
    'create-token-link': '建立 Token →',
    'ai-section': 'AI 提供商',
    'provider-label': '提供商',
    'api-key-label': 'API 金鑰',
    'model-label': '模型',
    'output-section': '輸出',
    'style-label': '輸出風格',
    'summary-title': 'PR 描述',
    'summary-desc': '包含所有 commit 的整體描述與測試注意事項',
    'per-commit-title': '逐 Commit 說明',
    'per-commit-desc': '逐一說明每個 commit 的變更內容',
    'response-language-label': '輸出語言',
    'custom-instructions-label': '自訂指令',
    'custom-instructions-hint': '加在每次 prompt 的開頭，可用來強制執行規範、格式或審查重點。',
    'custom-instructions-title-label': '用於標題',
    'custom-instructions-title-placeholder': '例如：標題開頭一律加上 Jira ticket ID。',
    'custom-instructions-summary-label': '用於描述',
    'custom-instructions-summary-placeholder': '例如：必須標示缺少測試的地方。著重安全性問題。',
    'save-btn': '儲存設定',
    'save-success': '設定已儲存',
    'save-error': '儲存失敗',
    'test-conn-btn': '測試連線',
    'test-conn-testing': '測試中…',
    'test-conn-success': '連線成功',
    'test-conn-no-key': '請先填入 API 金鑰',
    'scan-btn': '掃描',
    'scan-no-key': '請先填入 API 金鑰',
    'scan-success': '找到 {n} 個模型',
    'scan-error': '無法取得模型列表',
    'model-no-match': '找不到相符的模型 — 按 Enter 直接使用自訂名稱',
    'get-key-link': '取得 API 金鑰 →',
    'provider-key-set': '已設定金鑰',
    'provider-key-missing': '未設定金鑰',
    'provider-active': '使用中',
    'provider-set-active': '改用這個提供商',
    'tier-fast': '快速',
    'tier-balanced': '平衡',
    'tier-best': '最強',
    'badge-reasoning': '推理',
    'snapshots-show': '顯示 {n} 個日期快照',
    'snapshots-hide': '隱藏日期快照',
    'snapshots-group': '日期快照',
    'model-default': '預設：{model}',
    'model-warn-unlisted': '不在這把金鑰可用的模型清單中 — 可能已退役或無法使用。',
    'model-warn-unsupported': '這個模型無法在這裡產生文字（音訊、圖片、Embedding 或僅支援 Responses API）。',
  },
  'simplified-chinese': {
    'page-title': '设置',
    'ui-language-label': '界面语言',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': '建议使用 Classic token — Fine-grained token 需要组织管理员审批，Classic token 可立即使用。',
    'github-hint': '所需权限范围：',
    'create-token-link': '创建 Token →',
    'ai-section': 'AI 提供商',
    'provider-label': '提供商',
    'api-key-label': 'API 密钥',
    'model-label': '模型',
    'output-section': '输出',
    'style-label': '输出风格',
    'summary-title': 'PR 描述',
    'summary-desc': '包含所有 commit 的整体描述与测试注意事项',
    'per-commit-title': '逐 Commit 说明',
    'per-commit-desc': '逐一说明每个 commit 的变更内容',
    'response-language-label': '输出语言',
    'custom-instructions-label': '自定义指令',
    'custom-instructions-hint': '会加在每次 prompt 开头，可用于强制规范、格式或审查重点。',
    'custom-instructions-title-label': '用于标题',
    'custom-instructions-title-placeholder': '例如：标题开头统一加上 Jira ticket ID。',
    'custom-instructions-summary-label': '用于描述',
    'custom-instructions-summary-placeholder': '例如：必须标记缺少测试的地方，重点关注安全风险。',
    'save-btn': '保存设置',
    'save-success': '设置已保存',
    'save-error': '保存失败',
    'test-conn-btn': '测试连接',
    'test-conn-testing': '测试中…',
    'test-conn-success': '连接成功',
    'test-conn-no-key': '请先输入 API 密钥',
    'scan-btn': '扫描',
    'scan-no-key': '请先输入 API 密钥',
    'scan-success': '找到 {n} 个模型',
    'scan-error': '获取模型列表失败',
    'model-no-match': '找不到匹配的模型 — 按 Enter 直接使用自定义名称',
    'get-key-link': '获取 API 密钥 →',
    'provider-key-set': '已设置密钥',
    'provider-key-missing': '未设置密钥',
    'provider-active': '使用中',
    'provider-set-active': '改用这个提供商',
    'tier-fast': '快速',
    'tier-balanced': '均衡',
    'tier-best': '最强',
    'badge-reasoning': '推理',
    'snapshots-show': '显示 {n} 个日期快照',
    'snapshots-hide': '隐藏日期快照',
    'snapshots-group': '日期快照',
    'model-default': '默认：{model}',
    'model-warn-unlisted': '不在此密钥可用的模型列表中 — 可能已退役或不可用。',
    'model-warn-unsupported': '此模型无法在这里生成文本（音频、图像、Embedding 或仅支持 Responses API）。',
  },
  japanese: {
    'page-title': '設定',
    'ui-language-label': 'UI言語',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': 'Classic token を推奨します。Fine-grained token は組織管理者の承認が必要です。Classic token はすぐに利用できます。',
    'github-hint': '必要なスコープ:',
    'create-token-link': 'トークンを作成 →',
    'ai-section': 'AI プロバイダー',
    'provider-label': 'プロバイダー',
    'api-key-label': 'API キー',
    'model-label': 'モデル',
    'output-section': '出力',
    'style-label': 'スタイル',
    'summary-title': 'PR 説明',
    'summary-desc': 'すべてのコミットとテスト観点を含む全体説明',
    'per-commit-title': 'コミットごと',
    'per-commit-desc': '各コミットの内容を1つずつ説明',
    'response-language-label': '出力言語',
    'custom-instructions-label': 'カスタム指示',
    'custom-instructions-hint': '毎回のプロンプト先頭に追加します。規約、形式、レビュー観点を指定できます。',
    'custom-instructions-title-label': 'タイトル用',
    'custom-instructions-title-placeholder': '例: タイトルの先頭に必ず Jira チケット ID を付ける。',
    'custom-instructions-summary-label': '説明用',
    'custom-instructions-summary-placeholder': '例: テスト不足は必ず指摘し、セキュリティ影響を重視する。',
    'save-btn': '設定を保存',
    'save-success': '設定を保存しました',
    'save-error': '保存に失敗しました',
    'test-conn-btn': '接続テスト',
    'test-conn-testing': 'テスト中…',
    'test-conn-success': '接続成功',
    'test-conn-no-key': '先に API キーを入力してください',
    'scan-btn': 'スキャン',
    'scan-no-key': '先に API キーを入力してください',
    'scan-success': '{n} 件のモデルを検出',
    'scan-error': 'モデルの取得に失敗しました',
    'model-no-match': '一致するモデルなし — Enter でカスタム名として使用',
    'get-key-link': 'API キーを取得 →',
    'provider-key-set': 'キー設定済み',
    'provider-key-missing': 'キー未設定',
    'provider-active': '使用中',
    'provider-set-active': 'このプロバイダーを使う',
    'tier-fast': '高速',
    'tier-balanced': 'バランス',
    'tier-best': '最高性能',
    'badge-reasoning': '推論',
    'snapshots-show': '日付付きスナップショットを {n} 件表示',
    'snapshots-hide': '日付付きスナップショットを隠す',
    'snapshots-group': '日付付きスナップショット',
    'model-default': '既定値：{model}',
    'model-warn-unlisted': 'このキーのモデル一覧にありません — 提供終了または利用不可の可能性があります。',
    'model-warn-unsupported': 'このモデルではテキストを生成できません（音声・画像・Embedding、または Responses API 専用）。',
  },
  korean: {
    'page-title': '설정',
    'ui-language-label': 'UI 언어',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': 'Classic token 사용을 권장합니다. Fine-grained token은 조직 관리자 승인이 필요하며, Classic token은 즉시 사용할 수 있습니다.',
    'github-hint': '필수 권한 범위:',
    'create-token-link': '토큰 만들기 →',
    'ai-section': 'AI 제공자',
    'provider-label': '제공자',
    'api-key-label': 'API 키',
    'model-label': '모델',
    'output-section': '출력',
    'style-label': '스타일',
    'summary-title': 'PR 설명',
    'summary-desc': '모든 커밋과 테스트 포인트를 포함한 전체 설명',
    'per-commit-title': '커밋별',
    'per-commit-desc': '각 커밋 변경 내용을 하나씩 설명',
    'response-language-label': '출력 언어',
    'custom-instructions-label': '사용자 지침',
    'custom-instructions-hint': '매 프롬프트 앞에 추가됩니다. 규칙, 형식, 리뷰 초점을 지정할 수 있습니다.',
    'custom-instructions-title-label': '제목용',
    'custom-instructions-title-placeholder': '예: 제목 앞에 항상 Jira 티켓 ID를 붙일 것.',
    'custom-instructions-summary-label': '설명용',
    'custom-instructions-summary-placeholder': '예: 누락된 테스트를 반드시 표시하고 보안 영향을 우선으로 검토.',
    'save-btn': '설정 저장',
    'save-success': '설정이 저장되었습니다',
    'save-error': '저장에 실패했습니다',
    'test-conn-btn': '연결 테스트',
    'test-conn-testing': '테스트 중…',
    'test-conn-success': '연결됨',
    'test-conn-no-key': '먼저 API 키를 입력하세요',
    'scan-btn': '스캔',
    'scan-no-key': '먼저 API 키를 입력하세요',
    'scan-success': '{n}개 모델을 찾았습니다',
    'scan-error': '모델 목록을 가져오지 못했습니다',
    'model-no-match': '일치하는 모델 없음 — Enter를 눌러 사용자 지정 이름으로 사용',
    'get-key-link': 'API 키 발급 →',
    'provider-key-set': '키 설정됨',
    'provider-key-missing': '키 없음',
    'provider-active': '사용 중',
    'provider-set-active': '이 제공자 사용',
    'tier-fast': '빠름',
    'tier-balanced': '균형',
    'tier-best': '최고 성능',
    'badge-reasoning': '추론',
    'snapshots-show': '날짜 스냅샷 {n}개 표시',
    'snapshots-hide': '날짜 스냅샷 숨기기',
    'snapshots-group': '날짜 스냅샷',
    'model-default': '기본값: {model}',
    'model-warn-unlisted': '이 키의 모델 목록에 없습니다 — 지원이 종료되었거나 사용할 수 없을 수 있습니다.',
    'model-warn-unsupported': '이 모델로는 여기서 텍스트를 생성할 수 없습니다(오디오, 이미지, 임베딩 또는 Responses API 전용).',
  },
  spanish: {
    'page-title': 'Configuración',
    'ui-language-label': 'Idioma de la interfaz',
    'github-section': 'GitHub',
    'github-token-label': 'Token de acceso personal',
    'callout-text': 'Se recomienda usar un token Classic. Los tokens Fine-grained requieren aprobación del admin de la organización; los Classic funcionan de inmediato.',
    'github-hint': 'Alcance requerido:',
    'create-token-link': 'Crear token →',
    'ai-section': 'Proveedor de IA',
    'provider-label': 'Proveedor',
    'api-key-label': 'Clave API',
    'model-label': 'Modelo',
    'output-section': 'Salida',
    'style-label': 'Estilo',
    'summary-title': 'Descripción del PR',
    'summary-desc': 'Descripción general de todos los commits y notas de prueba',
    'per-commit-title': 'Por commit',
    'per-commit-desc': 'Explica qué hace cada commit, uno por uno',
    'response-language-label': 'Idioma de salida',
    'custom-instructions-label': 'Instrucciones personalizadas',
    'custom-instructions-hint': 'Se agrega al inicio de cada prompt. Úsalo para imponer convenciones, formato o focos de revisión.',
    'custom-instructions-title-label': 'Para el título',
    'custom-instructions-title-placeholder': 'p. ej. Antepón siempre el ID del ticket de Jira al título.',
    'custom-instructions-summary-label': 'Para la descripción',
    'custom-instructions-summary-placeholder': 'p. ej. Marca siempre las pruebas faltantes. Enfócate en implicaciones de seguridad.',
    'save-btn': 'Guardar configuración',
    'save-success': 'Configuración guardada',
    'save-error': 'No se pudo guardar',
    'test-conn-btn': 'Probar conexión',
    'test-conn-testing': 'Probando…',
    'test-conn-success': 'Conectado',
    'test-conn-no-key': 'Primero ingresa una clave API',
    'scan-btn': 'Escanear',
    'scan-no-key': 'Primero ingresa una clave API',
    'scan-success': '{n} modelos encontrados',
    'scan-error': 'No se pudieron obtener los modelos',
    'model-no-match': 'Sin coincidencias — pulsa Enter para usarlo como modelo personalizado',
    'get-key-link': 'Obtener clave API →',
    'provider-key-set': 'Clave guardada',
    'provider-key-missing': 'Sin clave',
    'provider-active': 'Activo',
    'provider-set-active': 'Usar este proveedor',
    'tier-fast': 'Rápido',
    'tier-balanced': 'Equilibrado',
    'tier-best': 'Máximo',
    'badge-reasoning': 'Razonamiento',
    'snapshots-show': 'Mostrar {n} versiones con fecha',
    'snapshots-hide': 'Ocultar versiones con fecha',
    'snapshots-group': 'Versiones con fecha',
    'model-default': 'Predeterminado: {model}',
    'model-warn-unlisted': 'No figura en la lista de modelos de esta clave; puede estar retirado o no disponible.',
    'model-warn-unsupported': 'Este modelo no puede generar texto aquí (audio, imagen, embeddings o solo Responses API).',
  },
  portuguese: {
    'page-title': 'Configurações',
    'ui-language-label': 'Idioma da interface',
    'github-section': 'GitHub',
    'github-token-label': 'Token de acesso pessoal',
    'callout-text': 'Recomendamos usar token Classic. Tokens Fine-grained exigem aprovação do admin da organização; tokens Classic funcionam imediatamente.',
    'github-hint': 'Escopo necessário:',
    'create-token-link': 'Criar token →',
    'ai-section': 'Provedor de IA',
    'provider-label': 'Provedor',
    'api-key-label': 'Chave de API',
    'model-label': 'Modelo',
    'output-section': 'Saída',
    'style-label': 'Estilo',
    'summary-title': 'Descrição do PR',
    'summary-desc': 'Descrição geral cobrindo todos os commits e notas de teste',
    'per-commit-title': 'Por commit',
    'per-commit-desc': 'Explique o que cada commit faz, um por um',
    'response-language-label': 'Idioma de saída',
    'custom-instructions-label': 'Instruções personalizadas',
    'custom-instructions-hint': 'Adicionado ao início de cada prompt. Defina convenções, formato ou foco de revisão.',
    'custom-instructions-title-label': 'Para o título',
    'custom-instructions-title-placeholder': 'ex.: Sempre prefixe o título com o ID do ticket do Jira.',
    'custom-instructions-summary-label': 'Para a descrição',
    'custom-instructions-summary-placeholder': 'ex.: Sempre sinalize testes ausentes. Foque em impactos de segurança.',
    'save-btn': 'Salvar configurações',
    'save-success': 'Configurações salvas',
    'save-error': 'Falha ao salvar',
    'test-conn-btn': 'Testar conexão',
    'test-conn-testing': 'Testando…',
    'test-conn-success': 'Conectado',
    'test-conn-no-key': 'Digite uma chave de API primeiro',
    'scan-btn': 'Escanear',
    'scan-no-key': 'Digite uma chave de API primeiro',
    'scan-success': '{n} modelos encontrados',
    'scan-error': 'Falha ao buscar modelos',
    'model-no-match': 'Sem correspondência — pressione Enter para usar como modelo personalizado',
    'get-key-link': 'Obter chave de API →',
    'provider-key-set': 'Chave definida',
    'provider-key-missing': 'Sem chave',
    'provider-active': 'Ativo',
    'provider-set-active': 'Usar este provedor',
    'tier-fast': 'Rápido',
    'tier-balanced': 'Equilibrado',
    'tier-best': 'Máximo',
    'badge-reasoning': 'Raciocínio',
    'snapshots-show': 'Mostrar {n} versões datadas',
    'snapshots-hide': 'Ocultar versões datadas',
    'snapshots-group': 'Versões datadas',
    'model-default': 'Padrão: {model}',
    'model-warn-unlisted': 'Não está na lista de modelos desta chave — pode ter sido descontinuado ou estar indisponível.',
    'model-warn-unsupported': 'Este modelo não gera texto aqui (áudio, imagem, embeddings ou apenas Responses API).',
  },
  french: {
    'page-title': 'Paramètres',
    'ui-language-label': 'Langue de l’interface',
    'github-section': 'GitHub',
    'github-token-label': 'Jeton d’accès personnel',
    'callout-text': 'Le token Classic est recommandé. Les tokens Fine-grained nécessitent une approbation admin; les tokens Classic fonctionnent immédiatement.',
    'github-hint': 'Portée requise :',
    'create-token-link': 'Créer un token →',
    'ai-section': 'Fournisseur IA',
    'provider-label': 'Fournisseur',
    'api-key-label': 'Clé API',
    'model-label': 'Modèle',
    'output-section': 'Sortie',
    'style-label': 'Style',
    'summary-title': 'Description de PR',
    'summary-desc': 'Description globale couvrant tous les commits et les notes de test',
    'per-commit-title': 'Par commit',
    'per-commit-desc': 'Explique ce que fait chaque commit, un par un',
    'response-language-label': 'Langue de sortie',
    'custom-instructions-label': 'Instructions personnalisées',
    'custom-instructions-hint': 'Ajouté au début de chaque prompt. Imposer des conventions, un format ou des axes de revue.',
    'custom-instructions-title-label': 'Pour le titre',
    'custom-instructions-title-placeholder': 'ex. Toujours préfixer le titre par l’ID du ticket Jira.',
    'custom-instructions-summary-label': 'Pour la description',
    'custom-instructions-summary-placeholder': 'ex. Signaler toujours les tests manquants. Se concentrer sur la sécurité.',
    'save-btn': 'Enregistrer',
    'save-success': 'Paramètres enregistrés',
    'save-error': 'Échec de l’enregistrement',
    'test-conn-btn': 'Tester la connexion',
    'test-conn-testing': 'Test en cours…',
    'test-conn-success': 'Connecté',
    'test-conn-no-key': 'Saisissez d’abord une clé API',
    'scan-btn': 'Scanner',
    'scan-no-key': 'Saisissez d’abord une clé API',
    'scan-success': '{n} modèles trouvés',
    'scan-error': 'Impossible de récupérer les modèles',
    'model-no-match': 'Aucun résultat — appuyez sur Entrée pour l’utiliser comme modèle personnalisé',
    'get-key-link': 'Obtenir une clé API →',
    'provider-key-set': 'Clé enregistrée',
    'provider-key-missing': 'Aucune clé',
    'provider-active': 'Actif',
    'provider-set-active': 'Utiliser ce fournisseur',
    'tier-fast': 'Rapide',
    'tier-balanced': 'Équilibré',
    'tier-best': 'Meilleur',
    'badge-reasoning': 'Raisonnement',
    'snapshots-show': 'Afficher {n} versions datées',
    'snapshots-hide': 'Masquer les versions datées',
    'snapshots-group': 'Versions datées',
    'model-default': 'Par défaut : {model}',
    'model-warn-unlisted': 'Absent de la liste des modèles de cette clé — il est peut-être retiré ou indisponible.',
    'model-warn-unsupported': 'Ce modèle ne peut pas générer de texte ici (audio, image, embeddings ou Responses API uniquement).',
  },
  german: {
    'page-title': 'Einstellungen',
    'ui-language-label': 'Oberflächensprache',
    'github-section': 'GitHub',
    'github-token-label': 'Persönlicher Access Token',
    'callout-text': 'Classic-Token wird empfohlen. Fine-grained-Token benötigen die Freigabe eines Org-Admins; Classic-Token funktionieren sofort.',
    'github-hint': 'Erforderlicher Scope:',
    'create-token-link': 'Token erstellen →',
    'ai-section': 'KI-Anbieter',
    'provider-label': 'Anbieter',
    'api-key-label': 'API-Schlüssel',
    'model-label': 'Modell',
    'output-section': 'Ausgabe',
    'style-label': 'Stil',
    'summary-title': 'PR-Beschreibung',
    'summary-desc': 'Gesamtbeschreibung aller Commits inkl. Testhinweisen',
    'per-commit-title': 'Pro Commit',
    'per-commit-desc': 'Erklärt nacheinander, was jeder Commit macht',
    'response-language-label': 'Ausgabesprache',
    'custom-instructions-label': 'Benutzerdefinierte Anweisungen',
    'custom-instructions-hint': 'Wird jedem Prompt vorangestellt. Für Konventionen, Format oder Review-Fokus.',
    'custom-instructions-title-label': 'Für den Titel',
    'custom-instructions-title-placeholder': 'z. B. Dem Titel immer die Jira-Ticket-ID voranstellen.',
    'custom-instructions-summary-label': 'Für die Beschreibung',
    'custom-instructions-summary-placeholder': 'z. B. Fehlende Tests immer markieren. Auf Sicherheitsauswirkungen fokussieren.',
    'save-btn': 'Einstellungen speichern',
    'save-success': 'Einstellungen gespeichert',
    'save-error': 'Speichern fehlgeschlagen',
    'test-conn-btn': 'Verbindung testen',
    'test-conn-testing': 'Wird getestet…',
    'test-conn-success': 'Verbunden',
    'test-conn-no-key': 'Bitte zuerst API-Schlüssel eingeben',
    'scan-btn': 'Scannen',
    'scan-no-key': 'Bitte zuerst API-Schlüssel eingeben',
    'scan-success': '{n} Modelle gefunden',
    'scan-error': 'Modelle konnten nicht geladen werden',
    'model-no-match': 'Keine Treffer — mit Enter als eigenes Modell verwenden',
    'get-key-link': 'API-Schlüssel erstellen →',
    'provider-key-set': 'Schlüssel hinterlegt',
    'provider-key-missing': 'Kein Schlüssel',
    'provider-active': 'Aktiv',
    'provider-set-active': 'Diesen Anbieter verwenden',
    'tier-fast': 'Schnell',
    'tier-balanced': 'Ausgewogen',
    'tier-best': 'Beste',
    'badge-reasoning': 'Reasoning',
    'snapshots-show': '{n} datierte Versionen anzeigen',
    'snapshots-hide': 'Datierte Versionen ausblenden',
    'snapshots-group': 'Datierte Versionen',
    'model-default': 'Standard: {model}',
    'model-warn-unlisted': 'Nicht in der Modellliste dieses Schlüssels – möglicherweise eingestellt oder nicht verfügbar.',
    'model-warn-unsupported': 'Dieses Modell kann hier keinen Text erzeugen (Audio, Bild, Embedding oder nur Responses API).',
  },
  italian: {
    'page-title': 'Impostazioni',
    'ui-language-label': 'Lingua interfaccia',
    'github-section': 'GitHub',
    'github-token-label': 'Token di accesso personale',
    'callout-text': 'Consigliato il token Classic. I token Fine-grained richiedono approvazione admin; i token Classic funzionano subito.',
    'github-hint': 'Scope richiesto:',
    'create-token-link': 'Crea token →',
    'ai-section': 'Provider AI',
    'provider-label': 'Provider',
    'api-key-label': 'Chiave API',
    'model-label': 'Modello',
    'output-section': 'Output',
    'style-label': 'Stile',
    'summary-title': 'Descrizione PR',
    'summary-desc': 'Descrizione generale con tutti i commit e note di test',
    'per-commit-title': 'Per commit',
    'per-commit-desc': 'Spiega cosa fa ogni commit, uno per uno',
    'response-language-label': 'Lingua di output',
    'custom-instructions-label': 'Istruzioni personalizzate',
    'custom-instructions-hint': 'Aggiunte all’inizio di ogni prompt. Imposta convenzioni, formato o focus di review.',
    'custom-instructions-title-label': 'Per il titolo',
    'custom-instructions-title-placeholder': 'es. Anteponi sempre l’ID del ticket Jira al titolo.',
    'custom-instructions-summary-label': 'Per la descrizione',
    'custom-instructions-summary-placeholder': 'es. Segnala sempre i test mancanti. Concentrati sugli impatti di sicurezza.',
    'save-btn': 'Salva impostazioni',
    'save-success': 'Impostazioni salvate',
    'save-error': 'Salvataggio non riuscito',
    'test-conn-btn': 'Test connessione',
    'test-conn-testing': 'Test in corso…',
    'test-conn-success': 'Connesso',
    'test-conn-no-key': 'Inserisci prima una chiave API',
    'scan-btn': 'Scansiona',
    'scan-no-key': 'Inserisci prima una chiave API',
    'scan-success': '{n} modelli trovati',
    'scan-error': 'Impossibile recuperare i modelli',
    'model-no-match': 'Nessun risultato — premi Invio per usarlo come modello personalizzato',
    'get-key-link': 'Ottieni chiave API →',
    'provider-key-set': 'Chiave impostata',
    'provider-key-missing': 'Nessuna chiave',
    'provider-active': 'Attivo',
    'provider-set-active': 'Usa questo provider',
    'tier-fast': 'Veloce',
    'tier-balanced': 'Bilanciato',
    'tier-best': 'Migliore',
    'badge-reasoning': 'Ragionamento',
    'snapshots-show': 'Mostra {n} versioni datate',
    'snapshots-hide': 'Nascondi versioni datate',
    'snapshots-group': 'Versioni datate',
    'model-default': 'Predefinito: {model}',
    'model-warn-unlisted': 'Non è nell’elenco dei modelli di questa chiave: potrebbe essere dismesso o non disponibile.',
    'model-warn-unsupported': 'Questo modello non può generare testo qui (audio, immagini, embedding o solo Responses API).',
  },
  russian: {
    'page-title': 'Настройки',
    'ui-language-label': 'Язык интерфейса',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': 'Рекомендуется Classic token. Fine-grained token требует одобрения администратора организации; Classic token работает сразу.',
    'github-hint': 'Требуемые права:',
    'create-token-link': 'Создать токен →',
    'ai-section': 'Провайдер ИИ',
    'provider-label': 'Провайдер',
    'api-key-label': 'API-ключ',
    'model-label': 'Модель',
    'output-section': 'Вывод',
    'style-label': 'Стиль',
    'summary-title': 'Описание PR',
    'summary-desc': 'Общее описание по всем коммитам и заметкам по тестированию',
    'per-commit-title': 'По коммитам',
    'per-commit-desc': 'Объяснить по очереди, что делает каждый коммит',
    'response-language-label': 'Язык вывода',
    'custom-instructions-label': 'Пользовательские инструкции',
    'custom-instructions-hint': 'Добавляются в начало каждого prompt. Задайте формат, правила или фокус ревью.',
    'custom-instructions-title-label': 'Для заголовка',
    'custom-instructions-title-placeholder': 'напр.: Всегда добавляй в начало заголовка ID тикета Jira.',
    'custom-instructions-summary-label': 'Для описания',
    'custom-instructions-summary-placeholder': 'напр.: Всегда отмечай отсутствие тестов. Фокус на рисках безопасности.',
    'save-btn': 'Сохранить настройки',
    'save-success': 'Настройки сохранены',
    'save-error': 'Не удалось сохранить',
    'test-conn-btn': 'Проверить подключение',
    'test-conn-testing': 'Проверка…',
    'test-conn-success': 'Подключено',
    'test-conn-no-key': 'Сначала введите API-ключ',
    'scan-btn': 'Сканировать',
    'scan-no-key': 'Сначала введите API-ключ',
    'scan-success': 'Найдено моделей: {n}',
    'scan-error': 'Не удалось получить список моделей',
    'model-no-match': 'Совпадений нет — нажмите Enter, чтобы использовать своё название',
    'get-key-link': 'Получить API-ключ →',
    'provider-key-set': 'Ключ задан',
    'provider-key-missing': 'Нет ключа',
    'provider-active': 'Активен',
    'provider-set-active': 'Использовать этого провайдера',
    'tier-fast': 'Быстрая',
    'tier-balanced': 'Сбалансированная',
    'tier-best': 'Лучшая',
    'badge-reasoning': 'Рассуждение',
    'snapshots-show': 'Показать датированные версии ({n})',
    'snapshots-hide': 'Скрыть датированные версии',
    'snapshots-group': 'Датированные версии',
    'model-default': 'По умолчанию: {model}',
    'model-warn-unlisted': 'Нет в списке моделей для этого ключа — возможно, модель снята с поддержки или недоступна.',
    'model-warn-unsupported': 'Эта модель не может генерировать текст здесь (аудио, изображения, эмбеддинги или только Responses API).',
  },
  thai: {
    'page-title': 'การตั้งค่า',
    'ui-language-label': 'ภาษาหน้าอินเทอร์เฟซ',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': 'แนะนำให้ใช้ Classic token ส่วน Fine-grained token ต้องได้รับอนุมัติจากผู้ดูแลองค์กร และ Classic token ใช้งานได้ทันที',
    'github-hint': 'ขอบเขตสิทธิ์ที่ต้องใช้:',
    'create-token-link': 'สร้างโทเคน →',
    'ai-section': 'ผู้ให้บริการ AI',
    'provider-label': 'ผู้ให้บริการ',
    'api-key-label': 'คีย์ API',
    'model-label': 'โมเดล',
    'output-section': 'ผลลัพธ์',
    'style-label': 'รูปแบบ',
    'summary-title': 'คำอธิบาย PR',
    'summary-desc': 'คำอธิบายภาพรวมครอบคลุมทุก commit และหมายเหตุการทดสอบ',
    'per-commit-title': 'แยกตาม commit',
    'per-commit-desc': 'อธิบายว่าแต่ละ commit ทำอะไรทีละรายการ',
    'response-language-label': 'ภาษาผลลัพธ์',
    'custom-instructions-label': 'คำสั่งเพิ่มเติม',
    'custom-instructions-hint': 'จะถูกเติมไว้ต้น prompt ทุกครั้ง ใช้กำหนดรูปแบบ มาตรฐาน หรือจุดโฟกัสการรีวิว',
    'custom-instructions-title-label': 'สำหรับหัวข้อ',
    'custom-instructions-title-placeholder': 'เช่น ขึ้นต้นหัวข้อด้วย Jira ticket ID เสมอ',
    'custom-instructions-summary-label': 'สำหรับคำอธิบาย',
    'custom-instructions-summary-placeholder': 'เช่น ระบุจุดที่ไม่มีเทสต์เสมอ และโฟกัสผลกระทบด้านความปลอดภัย',
    'save-btn': 'บันทึกการตั้งค่า',
    'save-success': 'บันทึกการตั้งค่าแล้ว',
    'save-error': 'บันทึกไม่สำเร็จ',
    'test-conn-btn': 'ทดสอบการเชื่อมต่อ',
    'test-conn-testing': 'กำลังทดสอบ…',
    'test-conn-success': 'เชื่อมต่อสำเร็จ',
    'test-conn-no-key': 'กรอกคีย์ API ก่อน',
    'scan-btn': 'สแกน',
    'scan-no-key': 'กรอกคีย์ API ก่อน',
    'scan-success': 'พบโมเดล {n} รายการ',
    'scan-error': 'ไม่สามารถดึงรายการโมเดลได้',
    'model-no-match': 'ไม่พบรุ่นที่ตรงกัน — กด Enter เพื่อใช้ชื่อที่กำหนดเอง',
    'get-key-link': 'รับคีย์ API →',
    'provider-key-set': 'ตั้งค่าคีย์แล้ว',
    'provider-key-missing': 'ยังไม่มีคีย์',
    'provider-active': 'กำลังใช้',
    'provider-set-active': 'ใช้ผู้ให้บริการนี้',
    'tier-fast': 'เร็ว',
    'tier-balanced': 'สมดุล',
    'tier-best': 'ดีที่สุด',
    'badge-reasoning': 'ใช้เหตุผล',
    'snapshots-show': 'แสดงสแนปช็อตแบบระบุวันที่ {n} รายการ',
    'snapshots-hide': 'ซ่อนสแนปช็อตแบบระบุวันที่',
    'snapshots-group': 'สแนปช็อตแบบระบุวันที่',
    'model-default': 'ค่าเริ่มต้น: {model}',
    'model-warn-unlisted': 'ไม่อยู่ในรายการรุ่นของคีย์นี้ — อาจเลิกให้บริการแล้วหรือใช้งานไม่ได้',
    'model-warn-unsupported': 'รุ่นนี้สร้างข้อความในที่นี้ไม่ได้ (เสียง รูปภาพ Embedding หรือรองรับเฉพาะ Responses API)',
  },
  vietnamese: {
    'page-title': 'Cài đặt',
    'ui-language-label': 'Ngôn ngữ giao diện',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': 'Khuyến nghị dùng Classic token. Fine-grained token cần quản trị viên tổ chức phê duyệt; Classic token dùng ngay.',
    'github-hint': 'Phạm vi quyền cần có:',
    'create-token-link': 'Tạo token →',
    'ai-section': 'Nhà cung cấp AI',
    'provider-label': 'Nhà cung cấp',
    'api-key-label': 'API Key',
    'model-label': 'Mô hình',
    'output-section': 'Đầu ra',
    'style-label': 'Kiểu',
    'summary-title': 'Mô tả PR',
    'summary-desc': 'Mô tả tổng quan gồm mọi commit và ghi chú kiểm thử',
    'per-commit-title': 'Theo commit',
    'per-commit-desc': 'Giải thích từng commit làm gì, lần lượt',
    'response-language-label': 'Ngôn ngữ đầu ra',
    'custom-instructions-label': 'Hướng dẫn tùy chỉnh',
    'custom-instructions-hint': 'Được thêm vào đầu mỗi prompt. Dùng để áp quy ước, định dạng hoặc trọng tâm review.',
    'custom-instructions-title-label': 'Cho tiêu đề',
    'custom-instructions-title-placeholder': 'vd: Luôn thêm mã ticket Jira vào đầu tiêu đề.',
    'custom-instructions-summary-label': 'Cho mô tả',
    'custom-instructions-summary-placeholder': 'vd: Luôn nêu rõ phần thiếu test. Tập trung vào tác động bảo mật.',
    'save-btn': 'Lưu cài đặt',
    'save-success': 'Đã lưu cài đặt',
    'save-error': 'Lưu thất bại',
    'test-conn-btn': 'Kiểm tra kết nối',
    'test-conn-testing': 'Đang kiểm tra…',
    'test-conn-success': 'Đã kết nối',
    'test-conn-no-key': 'Hãy nhập API key trước',
    'scan-btn': 'Quét',
    'scan-no-key': 'Hãy nhập API key trước',
    'scan-success': 'Tìm thấy {n} mô hình',
    'scan-error': 'Không thể lấy danh sách mô hình',
    'model-no-match': 'Không có kết quả — nhấn Enter để dùng làm mô hình tùy chỉnh',
    'get-key-link': 'Lấy API key →',
    'provider-key-set': 'Đã có key',
    'provider-key-missing': 'Chưa có key',
    'provider-active': 'Đang dùng',
    'provider-set-active': 'Dùng nhà cung cấp này',
    'tier-fast': 'Nhanh',
    'tier-balanced': 'Cân bằng',
    'tier-best': 'Mạnh nhất',
    'badge-reasoning': 'Suy luận',
    'snapshots-show': 'Hiện {n} bản có ngày',
    'snapshots-hide': 'Ẩn các bản có ngày',
    'snapshots-group': 'Bản có ngày',
    'model-default': 'Mặc định: {model}',
    'model-warn-unlisted': 'Không có trong danh sách mô hình của key này — có thể đã ngừng hỗ trợ hoặc không khả dụng.',
    'model-warn-unsupported': 'Mô hình này không thể tạo văn bản ở đây (âm thanh, hình ảnh, embedding hoặc chỉ hỗ trợ Responses API).',
  },
  indonesian: {
    'page-title': 'Pengaturan',
    'ui-language-label': 'Bahasa antarmuka',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': 'Disarankan memakai Classic token. Fine-grained token memerlukan persetujuan admin organisasi; Classic token bisa langsung dipakai.',
    'github-hint': 'Cakupan yang diperlukan:',
    'create-token-link': 'Buat token →',
    'ai-section': 'Penyedia AI',
    'provider-label': 'Penyedia',
    'api-key-label': 'Kunci API',
    'model-label': 'Model',
    'output-section': 'Output',
    'style-label': 'Gaya',
    'summary-title': 'Deskripsi PR',
    'summary-desc': 'Deskripsi keseluruhan mencakup semua commit dan catatan pengujian',
    'per-commit-title': 'Per commit',
    'per-commit-desc': 'Jelaskan satu per satu apa yang dilakukan tiap commit',
    'response-language-label': 'Bahasa output',
    'custom-instructions-label': 'Instruksi khusus',
    'custom-instructions-hint': 'Ditambahkan di awal setiap prompt. Tetapkan konvensi, format, atau fokus review.',
    'custom-instructions-title-label': 'Untuk judul',
    'custom-instructions-title-placeholder': 'mis. Selalu awali judul dengan ID tiket Jira.',
    'custom-instructions-summary-label': 'Untuk deskripsi',
    'custom-instructions-summary-placeholder': 'mis. Selalu tandai test yang belum ada. Fokus pada dampak keamanan.',
    'save-btn': 'Simpan pengaturan',
    'save-success': 'Pengaturan tersimpan',
    'save-error': 'Gagal menyimpan',
    'test-conn-btn': 'Uji koneksi',
    'test-conn-testing': 'Menguji…',
    'test-conn-success': 'Terhubung',
    'test-conn-no-key': 'Masukkan API key terlebih dahulu',
    'scan-btn': 'Pindai',
    'scan-no-key': 'Masukkan API key terlebih dahulu',
    'scan-success': 'Ditemukan {n} model',
    'scan-error': 'Gagal mengambil daftar model',
    'model-no-match': 'Tidak ada yang cocok — tekan Enter untuk memakainya sebagai model kustom',
    'get-key-link': 'Dapatkan kunci API →',
    'provider-key-set': 'Kunci tersimpan',
    'provider-key-missing': 'Belum ada kunci',
    'provider-active': 'Aktif',
    'provider-set-active': 'Gunakan penyedia ini',
    'tier-fast': 'Cepat',
    'tier-balanced': 'Seimbang',
    'tier-best': 'Terbaik',
    'badge-reasoning': 'Penalaran',
    'snapshots-show': 'Tampilkan {n} versi bertanggal',
    'snapshots-hide': 'Sembunyikan versi bertanggal',
    'snapshots-group': 'Versi bertanggal',
    'model-default': 'Bawaan: {model}',
    'model-warn-unlisted': 'Tidak ada di daftar model kunci ini — mungkin sudah dihentikan atau tidak tersedia.',
    'model-warn-unsupported': 'Model ini tidak dapat menghasilkan teks di sini (audio, gambar, embedding, atau khusus Responses API).',
  },
  turkish: {
    'page-title': 'Ayarlar',
    'ui-language-label': 'Arayüz dili',
    'github-section': 'GitHub',
    'github-token-label': 'Kişisel Erişim Jetonu',
    'callout-text': 'Classic token önerilir. Fine-grained token için organizasyon yöneticisi onayı gerekir; Classic token hemen çalışır.',
    'github-hint': 'Gerekli kapsam:',
    'create-token-link': 'Jeton oluştur →',
    'ai-section': 'YZ Sağlayıcısı',
    'provider-label': 'Sağlayıcı',
    'api-key-label': 'API Anahtarı',
    'model-label': 'Model',
    'output-section': 'Çıktı',
    'style-label': 'Stil',
    'summary-title': 'PR Açıklaması',
    'summary-desc': 'Tüm commitleri ve test notlarını kapsayan genel açıklama',
    'per-commit-title': 'Commit bazında',
    'per-commit-desc': 'Her commitin ne yaptığını tek tek açıklar',
    'response-language-label': 'Çıktı dili',
    'custom-instructions-label': 'Özel talimatlar',
    'custom-instructions-hint': 'Her promptun başına eklenir. Kural, format veya inceleme odağı tanımlayabilirsiniz.',
    'custom-instructions-title-label': 'Başlık için',
    'custom-instructions-title-placeholder': 'ör. Başlığın başına her zaman Jira bilet kimliğini ekle.',
    'custom-instructions-summary-label': 'Açıklama için',
    'custom-instructions-summary-placeholder': 'örn. Eksik testleri mutlaka belirt. Güvenlik etkilerine odaklan.',
    'save-btn': 'Ayarları kaydet',
    'save-success': 'Ayarlar kaydedildi',
    'save-error': 'Kaydetme başarısız',
    'test-conn-btn': 'Bağlantıyı test et',
    'test-conn-testing': 'Test ediliyor…',
    'test-conn-success': 'Bağlandı',
    'test-conn-no-key': 'Önce bir API anahtarı girin',
    'scan-btn': 'Tara',
    'scan-no-key': 'Önce bir API anahtarı girin',
    'scan-success': '{n} model bulundu',
    'scan-error': 'Model listesi alınamadı',
    'model-no-match': 'Eşleşme yok — özel model olarak kullanmak için Enter’a basın',
    'get-key-link': 'API anahtarı al →',
    'provider-key-set': 'Anahtar ayarlı',
    'provider-key-missing': 'Anahtar yok',
    'provider-active': 'Etkin',
    'provider-set-active': 'Bu sağlayıcıyı kullan',
    'tier-fast': 'Hızlı',
    'tier-balanced': 'Dengeli',
    'tier-best': 'En iyi',
    'badge-reasoning': 'Akıl yürütme',
    'snapshots-show': 'Tarihli {n} sürümü göster',
    'snapshots-hide': 'Tarihli sürümleri gizle',
    'snapshots-group': 'Tarihli sürümler',
    'model-default': 'Varsayılan: {model}',
    'model-warn-unlisted': 'Bu anahtarın model listesinde yok — kullanımdan kaldırılmış veya erişilemez olabilir.',
    'model-warn-unsupported': 'Bu model burada metin üretemez (ses, görsel, embedding veya yalnızca Responses API).',
  },
  dutch: {
    'page-title': 'Instellingen',
    'ui-language-label': 'Interfacetaal',
    'github-section': 'GitHub',
    'github-token-label': 'Personal Access Token',
    'callout-text': 'Een Classic token wordt aanbevolen. Fine-grained tokens vereisen goedkeuring van een organisatiebeheerder; Classic tokens werken direct.',
    'github-hint': 'Benodigde scope:',
    'create-token-link': 'Token maken →',
    'ai-section': 'AI-provider',
    'provider-label': 'Provider',
    'api-key-label': 'API-sleutel',
    'model-label': 'Model',
    'output-section': 'Uitvoer',
    'style-label': 'Stijl',
    'summary-title': 'PR-beschrijving',
    'summary-desc': 'Algemene beschrijving van alle commits en testnotities',
    'per-commit-title': 'Per commit',
    'per-commit-desc': 'Leg per commit uit wat er is gedaan',
    'response-language-label': 'Uitvoertaal',
    'custom-instructions-label': 'Aangepaste instructies',
    'custom-instructions-hint': 'Wordt voor elke prompt toegevoegd. Dwing conventies, formaat of reviewfocus af.',
    'custom-instructions-title-label': 'Voor de titel',
    'custom-instructions-title-placeholder': 'bijv. Zet altijd het Jira-ticket-ID vóór de titel.',
    'custom-instructions-summary-label': 'Voor de beschrijving',
    'custom-instructions-summary-placeholder': 'bijv. Markeer altijd ontbrekende tests. Focus op security-impact.',
    'save-btn': 'Instellingen opslaan',
    'save-success': 'Instellingen opgeslagen',
    'save-error': 'Opslaan mislukt',
    'test-conn-btn': 'Verbinding testen',
    'test-conn-testing': 'Bezig met testen…',
    'test-conn-success': 'Verbonden',
    'test-conn-no-key': 'Voer eerst een API-sleutel in',
    'scan-btn': 'Scannen',
    'scan-no-key': 'Voer eerst een API-sleutel in',
    'scan-success': '{n} modellen gevonden',
    'scan-error': 'Modellen ophalen mislukt',
    'model-no-match': 'Geen resultaten — druk op Enter om het als eigen model te gebruiken',
    'get-key-link': 'API-sleutel aanmaken →',
    'provider-key-set': 'Sleutel ingesteld',
    'provider-key-missing': 'Geen sleutel',
    'provider-active': 'Actief',
    'provider-set-active': 'Deze provider gebruiken',
    'tier-fast': 'Snel',
    'tier-balanced': 'Gebalanceerd',
    'tier-best': 'Beste',
    'badge-reasoning': 'Redeneren',
    'snapshots-show': '{n} gedateerde versies tonen',
    'snapshots-hide': 'Gedateerde versies verbergen',
    'snapshots-group': 'Gedateerde versies',
    'model-default': 'Standaard: {model}',
    'model-warn-unlisted': 'Staat niet in de modellenlijst van deze sleutel — mogelijk uitgefaseerd of niet beschikbaar.',
    'model-warn-unsupported': 'Dit model kan hier geen tekst genereren (audio, afbeelding, embedding of alleen Responses API).',
  },
}

let currentUILang: UILanguage = 'english'

function applyTranslations(lang: UILanguage): void {
  currentUILang = lang
  const t = TRANSLATIONS[lang] ?? TRANSLATIONS.english

  // The attribute is an untyped string, so the lookup may still miss — hence the guard.
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const text = t[el.getAttribute('data-i18n') as TranslationKey]
    if (text !== undefined) el.textContent = text
  })

  document.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((el) => {
    const text = t[el.getAttribute('data-i18n-placeholder') as TranslationKey]
    if (text !== undefined) (el as HTMLInputElement | HTMLTextAreaElement).placeholder = text
  })

  const selected = UI_LANGUAGE_OPTIONS.find((item) => item.value === lang) ?? UI_LANGUAGE_OPTIONS[0]
  uiLangValue.textContent = selected.label
  document.documentElement.lang = selected.locale
  highlightActiveUILanguage(lang)
  refreshProviderUI()
}

// ── Password reveal ───────────────────────────────────────

const EYE_OPEN = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
  <path d="M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
  <circle cx="8" cy="8" r="2.25" stroke="currentColor" stroke-width="1.5"/>
</svg>`

const EYE_OFF = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
  <path d="M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
  <circle cx="8" cy="8" r="2.25" stroke="currentColor" stroke-width="1.5"/>
  <line x1="2.5" y1="2.5" x2="13.5" y2="13.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`

function initRevealButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('.reveal-btn').forEach((btn) => {
    const input = document.getElementById(btn.dataset.target!) as HTMLInputElement | null
    if (!input) return

    btn.innerHTML = EYE_OFF

    btn.addEventListener('click', () => {
      const isHidden = input.type === 'password'
      input.type = isHidden ? 'text' : 'password'
      btn.innerHTML = isHidden ? EYE_OPEN : EYE_OFF
      btn.setAttribute('aria-label', isHidden ? 'Hide value' : 'Show value')
    })
  })
}

// ── DOM refs ──────────────────────────────────────────────

const form = document.getElementById('settings-form') as HTMLFormElement
const saveBtn = document.getElementById('save-btn') as HTMLButtonElement
const statusMsg = document.getElementById('status-msg') as HTMLSpanElement
const brandVersion = document.getElementById('brand-version') as HTMLSpanElement
const uiLangButton = document.getElementById('ui-lang-button') as HTMLButtonElement
const uiLangPanel = document.getElementById('ui-lang-panel') as HTMLDivElement
const uiLangValue = document.getElementById('ui-lang-value') as HTMLSpanElement
const providerList = document.getElementById('provider-list') as HTMLDivElement
const providerPanel = document.getElementById('provider-panel') as HTMLDivElement
const providerPanelName = document.getElementById('provider-panel-name') as HTMLSpanElement
const providerPanelVendor = document.getElementById('provider-panel-vendor') as HTMLSpanElement
const activeBadge = document.getElementById('active-badge') as HTMLSpanElement
const useProviderBtn = document.getElementById('use-provider-btn') as HTMLButtonElement
const apiKeyInput = document.getElementById('ai-api-key') as HTMLInputElement
const apiKeyLink = document.getElementById('api-key-link') as HTMLAnchorElement
const tierGroup = document.getElementById('tier-group') as HTMLDivElement
const modelInput = document.getElementById('ai-model') as HTMLInputElement
const modelHint = document.getElementById('model-hint') as HTMLParagraphElement
const modelCombobox = document.getElementById('model-combobox') as HTMLDivElement
const modelListbox = document.getElementById('model-listbox') as HTMLUListElement
const modelCaret = document.getElementById('model-caret') as HTMLButtonElement
const testConnBtn = document.getElementById('test-conn-btn') as HTMLButtonElement
const testConnResult = document.getElementById('test-conn-result') as HTMLSpanElement
const scanModelsBtn = document.getElementById('scan-models-btn') as HTMLButtonElement
const scanResult = document.getElementById('scan-result') as HTMLParagraphElement

// ── Provider state ────────────────────────────────────────

/** Unsaved edits for every provider — Save writes them all, so switching tabs loses nothing. */
let drafts: Record<AIProvider, ProviderConfig> = structuredClone(DEFAULT_SETTINGS.providers)
/** The provider the GitHub buttons use. */
let activeProvider: AIProvider = DEFAULT_SETTINGS.aiProvider
/** The provider shown in the panel. */
let editingProvider: AIProvider = DEFAULT_SETTINGS.aiProvider

/** Models returned by the last scan, kept per provider so switching back keeps them. */
const scannedModels: Partial<Record<AIProvider, ModelListEntry[]>> = {}

/** A scan is the truth about what a key can use; before one, offer the well-known models. */
function availableModelIds(provider: AIProvider): string[] {
  return scannedModels[provider]?.map((m) => m.id) ?? PROVIDER_META[provider].knownModels
}

function reasoningHints(provider: AIProvider): Record<string, boolean> {
  const hints: Record<string, boolean> = {}
  for (const m of scannedModels[provider] ?? []) {
    if (m.reasoning !== undefined) hints[m.id] = m.reasoning
  }
  return hints
}

function commitInputs(): void {
  drafts[editingProvider] = { apiKey: apiKeyInput.value.trim(), model: modelInput.value.trim() }
}

// ── Provider list ─────────────────────────────────────────

function renderProviderList(): void {
  const t = TRANSLATIONS[currentUILang]
  providerList.innerHTML = AI_PROVIDERS.map((id) => {
    const meta = PROVIDER_META[id]
    const { apiKey, model } = drafts[id]
    const selected = id === editingProvider
    const activeTag = id === activeProvider
      ? `<span class="active-badge active-badge--sm">${escapeHtml(t['provider-active'])}</span>`
      : ''
    return `
      <button type="button" role="tab" class="provider-item${selected ? ' provider-item--selected' : ''}"
        id="provider-tab-${id}" data-provider="${id}" aria-selected="${selected}"
        aria-controls="provider-panel" tabindex="${selected ? 0 : -1}">
        <span class="provider-item-top">
          <span class="provider-name">${meta.label}</span>${activeTag}
        </span>
        <span class="provider-sub">${meta.vendor}</span>
        <span class="provider-status${apiKey ? ' provider-status--ok' : ''}">${escapeHtml(apiKey ? t['provider-key-set'] : t['provider-key-missing'])}</span>
        ${apiKey && model ? `<span class="provider-model">${escapeHtml(model)}</span>` : ''}
      </button>`
  }).join('')
  providerPanel.setAttribute('aria-labelledby', `provider-tab-${editingProvider}`)
}

function renderPanelHead(): void {
  const isActive = editingProvider === activeProvider
  activeBadge.hidden = !isActive
  useProviderBtn.hidden = isActive
}

/** Show a provider in the panel, filling the inputs from its draft. */
function loadPanel(): void {
  const meta = PROVIDER_META[editingProvider]
  const draft = drafts[editingProvider]

  providerPanelName.textContent = meta.label
  providerPanelVendor.textContent = meta.vendor
  apiKeyInput.value = draft.apiKey
  apiKeyInput.placeholder = meta.keyPlaceholder
  apiKeyLink.href = meta.keyUrl
  modelInput.value = draft.model || DEFAULT_MODEL[editingProvider]

  showSnapshots = false
  closeModelList()
  testConnResult.textContent = ''
  testConnResult.className = 'test-result'
  scanResult.textContent = ''

  renderPanelHead()
  refreshModelField()
  scheduleAutoScan(0)
}

function selectProvider(next: AIProvider, focusTab = false): void {
  if (next !== editingProvider) {
    commitInputs()
    editingProvider = next
    loadPanel()
  }
  renderProviderList()
  if (focusTab) document.getElementById(`provider-tab-${next}`)?.focus()
}

/** Re-render everything whose text comes from JS, after the UI language changes. */
function refreshProviderUI(): void {
  renderProviderList()
  refreshModelField()
}

providerList.addEventListener('click', (e) => {
  const tab = (e.target as HTMLElement).closest<HTMLButtonElement>('.provider-item')
  if (tab?.dataset.provider) selectProvider(tab.dataset.provider as AIProvider)
})

providerList.addEventListener('keydown', (e) => {
  const index = AI_PROVIDERS.indexOf(editingProvider)
  const step: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
  let next: number | undefined
  if (e.key in step) next = (index + step[e.key] + AI_PROVIDERS.length) % AI_PROVIDERS.length
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = AI_PROVIDERS.length - 1
  if (next === undefined) return
  e.preventDefault()
  selectProvider(AI_PROVIDERS[next], true)
})

useProviderBtn.addEventListener('click', () => {
  activeProvider = editingProvider
  renderPanelHead()
  renderProviderList()
})

apiKeyInput.addEventListener('input', () => {
  drafts[editingProvider].apiKey = apiKeyInput.value.trim()
  renderProviderList()
  scheduleAutoScan()
})

// ── Model tiers & compatibility hint ──────────────────────

const TIER_LABEL = { fast: 'tier-fast', balanced: 'tier-balanced', best: 'tier-best' } as const satisfies Record<Tier, TranslationKey>

function updateTierChips(): void {
  const ids = availableModelIds(editingProvider)
  const current = modelInput.value.trim()
  tierGroup.querySelectorAll<HTMLButtonElement>('.tier-chip').forEach((chip) => {
    const pick = pickTierModel(editingProvider, chip.dataset.tier as Tier, ids)
    const on = !!pick && pick === current
    chip.disabled = !pick
    chip.dataset.model = pick ?? ''
    chip.title = pick ?? ''
    chip.classList.toggle('tier-chip--active', on)
    chip.setAttribute('aria-pressed', String(on))
  })
}

/** An alias counts as listed when the scan only returned its dated snapshot, and vice versa. */
function isListed(provider: AIProvider, model: string): boolean {
  const base = describeModel(provider, model).base
  return availableModelIds(provider).some((id) => id === model || describeModel(provider, id).base === base)
}

function updateModelHint(): void {
  const t = TRANSLATIONS[currentUILang]
  const provider = editingProvider
  const model = modelInput.value.trim()

  let text = t['model-default'].replace('{model}', DEFAULT_MODEL[provider])
  let warn = false
  if (model && !isTextModel(provider, model)) {
    text = t['model-warn-unsupported']
    warn = true
  } else if (model && scannedModels[provider] && !isListed(provider, model)) {
    text = t['model-warn-unlisted']
    warn = true
  }
  modelHint.textContent = text
  modelHint.classList.toggle('hint--warn', warn)
}

function refreshModelField(): void {
  updateTierChips()
  updateModelHint()
  if (isModelListOpen()) renderModelOptions(modelInput.value)
}

function onModelChanged(): void {
  drafts[editingProvider].model = modelInput.value.trim()
  updateTierChips()
  updateModelHint()
  renderProviderList()
}

tierGroup.addEventListener('click', (e) => {
  const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('.tier-chip')
  if (chip?.dataset.model) selectModel(chip.dataset.model)
})

// ── Model combobox ────────────────────────────────────────

type ListItem = { kind: 'model'; id: string } | { kind: 'toggle' }

let visibleItems: ListItem[] = []
let activeIndex = -1
/** Dated snapshots stay folded until asked for; typing searches them regardless. */
let showSnapshots = false

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
}

function highlightMatch(model: string, query: string): string {
  const at = query ? model.toLowerCase().indexOf(query) : -1
  if (at === -1) return escapeHtml(model)
  return (
    escapeHtml(model.slice(0, at)) +
    `<mark>${escapeHtml(model.slice(at, at + query.length))}</mark>` +
    escapeHtml(model.slice(at + query.length))
  )
}

function modelBadges(info: ModelInfo): string {
  const t = TRANSLATIONS[currentUILang]
  const tier = info.tier
    ? `<span class="model-badge model-badge--${info.tier}">${escapeHtml(t[TIER_LABEL[info.tier]])}</span>`
    : ''
  const reasoning = info.reasoning
    ? `<span class="model-badge model-badge--reasoning">${escapeHtml(t['badge-reasoning'])}</span>`
    : ''
  return `<span class="model-badges">${tier}${reasoning}</span>`
}

function renderModelOptions(query: string): void {
  const t = TRANSLATIONS[currentUILang]
  const q = query.trim().toLowerCase()
  const matches = (m: ModelInfo) => !q || m.id.toLowerCase().includes(q)
  const { groups, snapshots } = groupModels(editingProvider, availableModelIds(editingProvider), reasoningHints(editingProvider))

  const sections = groups
    .map((g) => ({ label: g.label, models: g.models.filter(matches) }))
    .filter((g) => g.models.length > 0)
  const snapshotMatches = snapshots.filter(matches)
  if (snapshotMatches.length && (q || showSnapshots)) {
    sections.push({ label: t['snapshots-group'], models: snapshotMatches })
  }

  visibleItems = []
  if (sections.length === 0) {
    activeIndex = -1
    modelListbox.innerHTML = `<li class="combobox-empty">${escapeHtml(t['model-no-match'])}</li>`
    return
  }

  const selected = modelInput.value.trim()
  let html = ''
  for (const section of sections) {
    html += `<li class="combobox-group" role="presentation">${escapeHtml(section.label)}</li>`
    for (const info of section.models) {
      const i = visibleItems.push({ kind: 'model', id: info.id }) - 1
      const isSelected = info.id === selected
      html += `<li class="combobox-option${isSelected ? ' combobox-option--selected' : ''}" role="option" id="model-option-${i}" aria-selected="${isSelected}" data-index="${i}"><span class="combobox-option-text">${highlightMatch(info.id, q)}</span>${modelBadges(info)}</li>`
    }
  }
  if (!q && snapshots.length) {
    const i = visibleItems.push({ kind: 'toggle' }) - 1
    const label = showSnapshots ? t['snapshots-hide'] : t['snapshots-show'].replace('{n}', String(snapshots.length))
    html += `<li class="combobox-option combobox-toggle" role="option" id="model-option-${i}" aria-selected="false" data-index="${i}">${escapeHtml(label)}</li>`
  }
  modelListbox.innerHTML = html

  if (activeIndex >= visibleItems.length) activeIndex = visibleItems.length - 1
  syncActiveOption()
}

function syncActiveOption(): void {
  const items = [...modelListbox.querySelectorAll<HTMLLIElement>('.combobox-option')]
  items.forEach((item, i) => item.classList.toggle('combobox-option--active', i === activeIndex))

  const active = items[activeIndex]
  if (active) {
    modelInput.setAttribute('aria-activedescendant', active.id)
    active.scrollIntoView({ block: 'nearest' })
  } else {
    modelInput.removeAttribute('aria-activedescendant')
  }
}

/** `filter` shows only options matching what is typed; otherwise the whole list opens. */
function openModelList(filter: boolean): void {
  activeIndex = -1
  renderModelOptions(filter ? modelInput.value : '')
  modelCombobox.classList.add('combobox--open')
  modelInput.setAttribute('aria-expanded', 'true')
}

function closeModelList(): void {
  activeIndex = -1
  modelCombobox.classList.remove('combobox--open')
  modelInput.setAttribute('aria-expanded', 'false')
  modelInput.removeAttribute('aria-activedescendant')
}

function isModelListOpen(): boolean {
  return modelCombobox.classList.contains('combobox--open')
}

function moveActiveOption(step: number): void {
  if (visibleItems.length === 0) return
  activeIndex = (activeIndex + step + visibleItems.length) % visibleItems.length
  syncActiveOption()
}

function selectModel(model: string): void {
  modelInput.value = model
  closeModelList()
  modelInput.focus()
  onModelChanged()
}

function commitItem(index: number): void {
  const item = visibleItems[index]
  if (!item) return
  if (item.kind === 'model') {
    selectModel(item.id)
    return
  }
  // The toggle only appears on the unfiltered list, and stays highlighted after it flips.
  showSnapshots = !showSnapshots
  renderModelOptions('')
  activeIndex = visibleItems.findIndex((i) => i.kind === 'toggle')
  syncActiveOption()
}

modelInput.addEventListener('input', () => {
  openModelList(true)
  onModelChanged()
})

modelInput.addEventListener('mousedown', () => {
  if (!isModelListOpen()) openModelList(false)
})

modelInput.addEventListener('keydown', (e) => {
  switch (e.key) {
    case 'ArrowDown':
    case 'ArrowUp':
      e.preventDefault()
      if (!isModelListOpen()) {
        openModelList(false)
        moveActiveOption(e.key === 'ArrowDown' ? 0 : -1)
      } else {
        moveActiveOption(e.key === 'ArrowDown' ? 1 : -1)
      }
      break
    case 'Enter':
      if (!isModelListOpen()) break
      // Never let Enter submit the form while the list is open; a typed model
      // that matches nothing is still valid, so only commit an active option.
      e.preventDefault()
      if (activeIndex >= 0) commitItem(activeIndex)
      else closeModelList()
      break
    case 'Escape':
      if (isModelListOpen()) {
        e.preventDefault()
        e.stopPropagation()
        closeModelList()
      }
      break
    case 'Tab':
      closeModelList()
      break
  }
})

// mousedown would blur the input before click lands, so keep focus here.
modelListbox.addEventListener('mousedown', (e) => e.preventDefault())

modelListbox.addEventListener('click', (e) => {
  const option = (e.target as HTMLElement).closest<HTMLLIElement>('.combobox-option')
  if (option?.dataset.index) commitItem(Number(option.dataset.index))
})

modelCaret.addEventListener('click', () => {
  if (isModelListOpen()) closeModelList()
  else openModelList(false)
})

// composedPath, not contains: a click on the snapshot toggle re-renders the list,
// detaching the clicked element before this handler runs.
document.addEventListener('click', (e) => {
  if (!e.composedPath().includes(modelCombobox)) closeModelList()
})

function renderUILanguageOptions(): void {
  uiLangPanel.innerHTML = UI_LANGUAGE_OPTIONS
    .map((item) => `
      <button type="button" class="ui-lang-option" data-lang="${item.value}" role="menuitemradio">
        ${item.label}
      </button>
    `)
    .join('')
}

function highlightActiveUILanguage(lang: UILanguage): void {
  document.querySelectorAll<HTMLButtonElement>('.ui-lang-option').forEach((button) => {
    const active = button.dataset.lang === lang
    button.classList.toggle('ui-lang-option--active', active)
    button.setAttribute('aria-checked', String(active))
  })
}

function toggleUILanguagePanel(expanded: boolean): void {
  uiLangPanel.classList.toggle('ui-lang-panel--open', expanded)
  uiLangButton.setAttribute('aria-expanded', String(expanded))
}


// ── Load settings ─────────────────────────────────────────

async function loadSettings(): Promise<void> {
  const settings = await getSettings()

  ;(form.elements.namedItem('githubToken') as HTMLInputElement).value = settings.githubToken
  ;(form.elements.namedItem('responseLanguage') as HTMLSelectElement).value = settings.responseLanguage
  ;(form.elements.namedItem('titlePrompt') as HTMLTextAreaElement).value = settings.titlePrompt
  ;(form.elements.namedItem('summaryPrompt') as HTMLTextAreaElement).value = settings.summaryPrompt
  form.querySelectorAll<HTMLInputElement>('input[name="outputStyle"]').forEach((r) => {
    r.checked = r.value === settings.outputStyle
  })

  drafts = structuredClone(settings.providers)
  activeProvider = settings.aiProvider
  editingProvider = settings.aiProvider

  applyTranslations(settings.uiLanguage)
  loadPanel()
  renderProviderList()
}

// ── Status message ────────────────────────────────────────

function showStatus(key: 'save-success' | 'save-error', isError = false): void {
  statusMsg.textContent = TRANSLATIONS[currentUILang][key]
  statusMsg.className = `status-msg ${isError ? 'status-msg--error' : 'status-msg--success'}`
  setTimeout(() => {
    statusMsg.textContent = ''
    statusMsg.className = 'status-msg'
  }, 3000)
}

// ── UI language picker ────────────────────────────────────

uiLangButton.addEventListener('click', (e) => {
  e.stopPropagation()
  const expanded = uiLangButton.getAttribute('aria-expanded') === 'true'
  toggleUILanguagePanel(!expanded)
})

uiLangPanel.addEventListener('click', async (e) => {
  const target = (e.target as HTMLElement).closest<HTMLButtonElement>('.ui-lang-option')
  if (!target?.dataset.lang) return

  const next = target.dataset.lang as UILanguage
  if (next === currentUILang) {
    toggleUILanguagePanel(false)
    return
  }

  applyTranslations(next)
  toggleUILanguagePanel(false)

  const settings = await getSettings()
  await saveSettings({ ...settings, uiLanguage: next })
})

document.addEventListener('click', (e) => {
  const target = e.target as Node
  if (!uiLangPanel.contains(target) && !uiLangButton.contains(target)) {
    toggleUILanguagePanel(false)
  }
})

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleUILanguagePanel(false)
})


// ── Save ──────────────────────────────────────────────────

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  saveBtn.disabled = true

  try {
    commitInputs()
    const formData = new FormData(form)
    const providers = structuredClone(drafts)
    for (const id of AI_PROVIDERS) providers[id].model ||= DEFAULT_MODEL[id]

    const settings: ExtensionSettings = {
      githubToken: (formData.get('githubToken') as string).trim(),
      aiProvider: activeProvider,
      providers,
      responseLanguage: (formData.get('responseLanguage') as ResponseLanguage) || 'english',
      outputStyle: (formData.get('outputStyle') as OutputStyle) || 'summary',
      titlePrompt: (formData.get('titlePrompt') as string).trim(),
      summaryPrompt: (formData.get('summaryPrompt') as string).trim(),
      uiLanguage: currentUILang,
    }

    await saveSettings(settings)
    showStatus('save-success')
  } catch (err) {
    const msg = err instanceof Error ? err.message : TRANSLATIONS[currentUILang]['save-error']
    statusMsg.textContent = msg
    statusMsg.className = 'status-msg status-msg--error'
    setTimeout(() => { statusMsg.textContent = ''; statusMsg.className = 'status-msg' }, 3000)
  } finally {
    saveBtn.disabled = false
  }
})

// ── Test connection ───────────────────────────────────────

function showTestResult(key: 'test-conn-success' | 'test-conn-no-key', isError = false, overrideMsg?: string): void {
  const t = TRANSLATIONS[currentUILang]
  testConnResult.textContent = overrideMsg ?? t[key]
  testConnResult.className = `test-result ${isError ? 'test-result--error' : 'test-result--success'}`
  setTimeout(() => {
    testConnResult.textContent = ''
    testConnResult.className = 'test-result'
  }, 4000)
}

testConnBtn.addEventListener('click', async () => {
  const t = TRANSLATIONS[currentUILang]
  const provider = editingProvider
  const apiKey = apiKeyInput.value.trim()
  const model = modelInput.value.trim() || DEFAULT_MODEL[provider]

  if (!apiKey) {
    showTestResult('test-conn-no-key', true)
    return
  }

  testConnBtn.disabled = true
  testConnResult.textContent = t['test-conn-testing']
  testConnResult.className = 'test-result'

  try {
    await testConnection(provider, apiKey, model)
    if (provider === editingProvider) showTestResult('test-conn-success', false)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (provider === editingProvider) showTestResult('test-conn-no-key', true, msg)
  } finally {
    testConnBtn.disabled = false
  }
})

// ── Scan models ───────────────────────────────────────────

/** Bumped per scan so a slow response cannot overwrite a newer one. */
let scanRun = 0

async function scanModels(provider: AIProvider, apiKey: string, silent: boolean): Promise<void> {
  const t = TRANSLATIONS[currentUILang]

  if (!apiKey) {
    if (!silent) {
      scanResult.textContent = t['scan-no-key']
      scanResult.style.color = 'var(--error)'
    }
    return
  }

  const run = ++scanRun
  scanModelsBtn.disabled = true
  scanModelsBtn.classList.add('scanning')
  scanResult.textContent = ''
  scanResult.style.color = ''

  try {
    const models = await listTextModels(provider, apiKey)
    // Keep the result even if the user moved on — switching back should not rescan.
    scannedModels[provider] = models
    if (run !== scanRun || provider !== editingProvider) return

    refreshModelField()
    scanResult.textContent = t['scan-success'].replace('{n}', String(models.length))
    scanResult.style.color = 'var(--success)'
  } catch (err) {
    // An automatic scan runs without being asked for — a half-typed or wrong
    // key should not paint the page red. The Scan button still reports errors.
    if (run !== scanRun || silent) return
    scanResult.textContent = err instanceof Error ? err.message : t['scan-error']
    scanResult.style.color = 'var(--error)'
  } finally {
    if (run === scanRun) {
      scanModelsBtn.disabled = false
      scanModelsBtn.classList.remove('scanning')
    }
  }
}

// ── Automatic scan ────────────────────────────────────────

/** Shortest plausible key — avoids firing a request on every keystroke of a paste-in-progress. */
const MIN_API_KEY_LENGTH = 20

/** provider+key pairs already attempted, so toggling back and forth refetches nothing. */
const autoScanned = new Set<string>()
let autoScanTimer: number | undefined

function autoScanModels(): void {
  const provider = editingProvider
  const apiKey = apiKeyInput.value.trim()
  if (apiKey.length < MIN_API_KEY_LENGTH) return

  const pair = `${provider}:${apiKey}`
  if (autoScanned.has(pair)) return
  autoScanned.add(pair)

  void scanModels(provider, apiKey, true)
}

function scheduleAutoScan(delay = 700): void {
  clearTimeout(autoScanTimer)
  autoScanTimer = window.setTimeout(autoScanModels, delay)
}

scanModelsBtn.addEventListener('click', () => {
  const provider = editingProvider
  const apiKey = apiKeyInput.value.trim()
  autoScanned.add(`${provider}:${apiKey}`)
  void scanModels(provider, apiKey, false)
})

// ── Version badge ─────────────────────────────────────────

function showVersion(): void {
  // Absent when the page is opened outside the extension (e.g. a local build preview).
  const version = chrome.runtime?.getManifest?.().version
  if (version) brandVersion.textContent = `v${version}`
}

renderUILanguageOptions()
showVersion()
void loadSettings()
initRevealButtons()
