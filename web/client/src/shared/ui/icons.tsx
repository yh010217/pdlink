import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  FilePlus2,
  FileText,
  GalleryVerticalEnd,
  GitBranch,
  Globe,
  Layers,
  Link2,
  Loader2,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  UploadCloud,
  X,
  type LucideProps,
} from 'lucide-react';

/**
 * 공용 아이콘 래퍼 (lucide-react 기반, 24 그리드 · 1.85 굵기 · currentColor).
 * 모든 아이콘을 동일한 광학 무게로 통일한다.
 */
export type IconProps = Omit<LucideProps, 'ref'> & { size?: number };

const DEFAULT_STROKE = 1.85;

function withDefaults(
  Component: React.ComponentType<LucideProps>,
  extraClassName?: string,
) {
  return function WrappedIcon({
    size = 18,
    strokeWidth = DEFAULT_STROKE,
    className,
    ...rest
  }: IconProps) {
    const mergedClass = [extraClassName, className].filter(Boolean).join(' ') || undefined;
    return (
      <Component
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
        focusable={false}
        className={mergedClass}
        {...rest}
      />
    );
  };
}

export const IconDocument = withDefaults(FileText);
export const IconFilePlus = withDefaults(FilePlus2);
export const IconLayers = withDefaults(Layers);
export const IconGitBranch = withDefaults(GitBranch);
export const IconMore = withDefaults(MoreHorizontal);
export const IconTrash = withDefaults(Trash2);
export const IconClock = withDefaults(Clock);
export const IconPanelLeftClose = withDefaults(PanelLeftClose);
export const IconPanelLeftOpen = withDefaults(PanelLeftOpen);
export const IconPanelRightClose = withDefaults(PanelRightClose);
export const IconPanelRightOpen = withDefaults(PanelRightOpen);
export const IconFiles = withDefaults(GalleryVerticalEnd);
export const IconCode = withDefaults(Code2);
export const IconChevronLeft = withDefaults(ChevronLeft);
export const IconChevronRight = withDefaults(ChevronRight);
export const IconChevronDown = withDefaults(ChevronDown);
export const IconArrowLeft = withDefaults(ArrowLeft);
export const IconArrowUp = withDefaults(ArrowUp);
export const IconArrowDown = withDefaults(ArrowDown);
export const IconClose = withDefaults(X);
export const IconCheck = withDefaults(Check);
export const IconCheckCircle = withDefaults(CheckCircle2);
export const IconAlertCircle = withDefaults(AlertCircle);
export const IconLoader = withDefaults(Loader2, 'spinner');
export const IconUpload = withDefaults(UploadCloud);
export const IconRefresh = withDefaults(RefreshCw);
export const IconCopy = withDefaults(Copy);
export const IconLink = withDefaults(Link2);
export const IconEdit = withDefaults(Pencil);
export const IconLogout = withDefaults(LogOut);
export const IconSearch = withDefaults(Search);
export const IconPlus = withDefaults(Plus);
export const IconGlobe = withDefaults(Globe);
export const IconPin = withDefaults(Pin);
export const IconStar = withDefaults(Star);
export const IconExternal = withDefaults(ExternalLink);
