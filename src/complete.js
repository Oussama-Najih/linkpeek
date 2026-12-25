import { savePicture } from './pictures';
import { loadPost, mergePosts } from './preview';

export const isIncomplete = (post) => post.pending || (post.image !== null && post.picture === null);

export async function completePost(post) {
  const reload = async (old) => ({ ...mergePosts(old, await loadPost(old.url)), savedAt: post.savedAt });
  const addPicture = async (to) =>
    (to.image && !to.picture ? { ...to, picture: await savePicture(to.image) } : to);

  const current = post.pending ? await reload(post) : post;
  try {
    return await addPicture(current);
  } catch {
    if (post.pending) return current;
  }
  const renewed = await reload(current);
  try {
    return await addPicture(renewed);
  } catch {
    return renewed;
  }
}
