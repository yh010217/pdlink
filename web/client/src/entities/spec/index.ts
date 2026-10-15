export { fetchSpecs, fetchSpec, fetchSpecLinks, createSpec, updateSpec, deleteSpec } from './api';
export type {
  Spec,
  SpecDetail,
  SpecPosition,
  SpecCodeLink,
  CreateSpecInput,
  UpdateSpecInput,
} from './api';
export { specShortUrl, specCommentTemplate, COMMENT_STYLES } from './links';
export type { CommentStyle } from './links';
