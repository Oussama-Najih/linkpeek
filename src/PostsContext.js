import { addNetworkStateListener } from 'expo-network';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { completePost, isIncomplete } from './complete';
import { confirmAction } from './confirm';
import { addToHistory, DEFAULT_LIMIT, importIntoHistory, readHistory, readLimit, replaceInHistory, writeHistory, writeLimit } from './history';
import { extractLinks } from './links';
import { useLock } from './LockContext';
import { deletePictures, keepOnlyPictures } from './pictures';
import { draftPost, loadPost, mergePosts } from './preview';
import { useSharedText } from './useSharedText';
import { Viewer } from './Viewer';

const MAX_LINKS = 10;

const Context = createContext(null);

export function usePosts() {
  const value = useContext(Context);
  if (!value) throw new Error('usePosts must be used inside PostsProvider');
  return value;
}

export function PostsProvider({ children }) {
  const { status, isOpen } = useLock();
  const [sharedAt, setSharedAt] = useState(0);
  const [posts, setPosts] = useState([]);
  const [opened, setOpened] = useState(null);
  const [pending, setPending] = useState(0);
  const [message, setMessage] = useState(null);
  const [limit, setLimitState] = useState(DEFAULT_LIMIT);
  const limitNow = useRef(DEFAULT_LIMIT);
  const loaded = useRef(false);
  const latest = useRef([]);
  const completing = useRef(false);
  const tried = useRef(new Set());

  const completeAll = useCallback(async () => {
    if (completing.current || !loaded.current) return;
    completing.current = true;
    try {
      for (;;) {
        const round = tried.current;
        const post = latest.current.find((p) => isIncomplete(p) && !round.has(p.id));
        if (!post) break;
        round.add(post.id);
        const done = await completePost(post);
        round.add(done.id);
        setPosts((all) => replaceInHistory(all, post.id, done));
      }
    } finally {
      completing.current = false;
    }
  }, []);

  useEffect(() => {
    void Promise.all([readHistory(), readLimit()]).then(([saved, savedLimit]) => {
      limitNow.current = savedLimit;
      setLimitState(savedLimit);
      keepOnlyPictures(new Set(saved.flatMap((p) => p.picture ?? [])));
      loaded.current = true;
      setPosts((current) => addToHistory(saved, current, savedLimit));
    });
  }, []);

  useEffect(() => {
    const used = new Set(posts.map((p) => p.picture));
    deletePictures(latest.current.flatMap((p) => (p.picture && !used.has(p.picture) ? p.picture : [])));
    latest.current = posts;
    if (!loaded.current) return;
    void writeHistory(posts);
    void completeAll();
  }, [posts, completeAll]);

  useEffect(() => {
    let online;
    const subscription = addNetworkStateListener(({ isInternetReachable }) => {
      if (isInternetReachable && !online) {
        tried.current = new Set();
        void completeAll();
      }
      online = isInternetReachable;
    });
    return () => subscription.remove();
  }, [completeAll]);

  const show = useCallback(async (text) => {
    const links = extractLinks(text).slice(0, MAX_LINKS);
    if (links.length === 0) {
      setMessage('Aucun lien trouvé. Copiez un lien ou un message qui en contient un.');
      return false;
    }
    setMessage(null);
    setPending((n) => n + 1);
    try {
      const drafts = links.map(draftPost);
      drafts.forEach((draft) => tried.current.add(draft.id));
      setPosts((current) => addToHistory(current, drafts, limitNow.current));
      const added = await Promise.all(links.map(loadPost));
      drafts.forEach((draft) => tried.current.delete(draft.id));
      setPosts((current) => drafts.reduce((all, draft, i) => {
        const saved = all.find((p) => p.id === draft.id);
        return saved ? replaceInHistory(all, draft.id, mergePosts(saved, added[i])) : all;
      }, current));
      if (added.length === 1) {
        const old = latest.current.find((p) => p.id === added[0].id);
        setOpened(old ? mergePosts(old, added[0]) : added[0]);
      }
    } finally {
      setPending((n) => n - 1);
    }
    return true;
  }, []);

  useSharedText((shared) => {
    setSharedAt(Date.now());
    void show(shared);
  });

  const remove = useCallback((post) => {
    confirmAction('Supprimer ce lien ?', post.title, 'Supprimer', () => {
      if (isOpen()) setPosts((all) => all.filter((p) => p.id !== post.id));
    });
  }, [isOpen]);

  const clear = useCallback(() => {
    confirmAction('Effacer tout l’historique ?', 'Tous les liens enregistrés seront supprimés de ce téléphone.', 'Tout effacer', () => {
      if (isOpen()) setPosts([]);
    });
  }, [isOpen]);

  const eraseAll = useCallback(() => {
    setOpened(null);
    setPosts([]);
  }, []);

  const setLimit = useCallback((next) => {
    const apply = () => {
      if (!isOpen()) return;
      limitNow.current = next;
      setLimitState(next);
      void writeLimit(next);
      setPosts((all) => (all.length > next ? all.slice(0, next) : all));
    };
    const extra = latest.current.length - next;
    if (extra <= 0) apply();
    else confirmAction(`Garder seulement ${next} liens ?`, `Liens les plus anciens supprimés de ce téléphone : ${extra}.`, 'Supprimer', apply);
  }, [isOpen]);

  const importPosts = useCallback((imported) => {
    const { posts: all, ...counts } = importIntoHistory(latest.current, imported, limitNow.current);
    if (counts.added > 0) setPosts(all);
    return counts;
  }, []);

  const value = useMemo(
    () => ({ posts, loading: pending > 0, message, setMessage, show, open: setOpened, remove, clear, limit, setLimit, importPosts, sharedAt, eraseAll }),
    [posts, pending, message, show, remove, clear, limit, setLimit, importPosts, sharedAt, eraseAll],
  );

  return (
    <Context.Provider value={value}>
      {children}
      {opened && status === 'open' ? <Viewer key={opened.id} post={opened} onClose={() => setOpened(null)} /> : null}
    </Context.Provider>
  );
}
