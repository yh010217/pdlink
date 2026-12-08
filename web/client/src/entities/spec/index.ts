export {
  fetchSpecs,
  fetchSpec,
  fetchSpecLinks,
  searchSpecs,
  createSpec,
  updateSpec,
  deleteSpec,
} from './api';
export type {
  Spec,
  SpecDetail,
  SpecSearchHit,
  SpecPosition,
  SpecCodeLink,
  CreateSpecInput,
  UpdateSpecInput,
} from './api';
export { specShortUrl, specCommentTemplate, COMMENT_STYLES } from './links';
export type { CommentStyle } from './links';
