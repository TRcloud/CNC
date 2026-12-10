import {
  createElement as createIcon,
  Activity, AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Bold, BookOpen, Boxes, Bug, Calculator,
  CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck, Clock, Code, Copy, Cpu, Database, Download,
  Ellipsis, ExternalLink, Eye, FileSpreadsheet, FileText, Filter, FlaskConical, FolderArchive, GitCompare,
  GripVertical, Heading2, History, Image, Italic, Keyboard, LayoutDashboard, Link, List, ListChecks, Menu,
  Milestone, Moon, NotebookPen, Package, Paperclip, Pencil, Plus, Printer, Quote, RotateCcw, Ruler, Save,
  Search, Settings, ShoppingCart, SquareKanban, Sun, Table, Tag, Target, Trash2, Truck, Undo2, Upload,
  Wallet, Wrench, X, Zap,
} from 'lucide';

const ICONS = {
  activity: Activity, alert: AlertTriangle, down: ArrowDown, up: ArrowUp, sort: ArrowUpDown, bold: Bold,
  book: BookOpen, boxes: Boxes, bug: Bug, calculator: Calculator, calendar: CalendarDays, check: Check,
  left: ChevronLeft, right: ChevronRight, ok: CircleCheck, clock: Clock, code: Code, copy: Copy, cpu: Cpu,
  database: Database, download: Download, more: Ellipsis, external: ExternalLink, eye: Eye,
  sheet: FileSpreadsheet, file: FileText, filter: Filter, flask: FlaskConical, archive: FolderArchive,
  compare: GitCompare, grip: GripVertical, h2: Heading2, history: History, image: Image, italic: Italic,
  keyboard: Keyboard, dashboard: LayoutDashboard, link: Link, list: List, checklist: ListChecks, menu: Menu,
  milestone: Milestone, moon: Moon, notebook: NotebookPen, package: Package, clip: Paperclip, edit: Pencil,
  plus: Plus, print: Printer, quote: Quote, reset: RotateCcw, ruler: Ruler, save: Save, search: Search,
  settings: Settings, cart: ShoppingCart, kanban: SquareKanban, sun: Sun, table: Table, tag: Tag,
  target: Target, trash: Trash2, truck: Truck, undo: Undo2, upload: Upload, wallet: Wallet, wrench: Wrench,
  x: X, zap: Zap,
};

export function icon(name, size = 18) {
  const node = ICONS[name];
  if (!node) throw new Error(`Bilinmeyen ikon: ${name}`);
  const svg = createIcon(node);
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('ico');
  return svg;
}
