import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import { colors } from './theme';

const BASE_URL = 'https://com.linkpeek.app/';
const REACH_TIMEOUT_MS = 15_000;

const embedPage = (src) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#fff}iframe{border:0;width:100%;height:100%;display:block}</style>
</head><body><iframe src="${src.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"
 allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen
 referrerpolicy="strict-origin-when-cross-origin"></iframe></body></html>`;

const detectEmpty = (textCounts) => `(function () {
  var tries = 0;
  var timer = setInterval(function () {
    var body = document.body;
    var visible = !!body && ((${textCounts} && body.innerText.trim().length > 0) ||
      Array.prototype.some.call(document.querySelectorAll('img,video,iframe'), function (el) {
        var box = el.getBoundingClientRect();
        return box.width > 30 && box.height > 30;
      }));
    if (visible) { clearInterval(timer); return; }
    if (++tries >= 16) { clearInterval(timer); window.ReactNativeWebView.postMessage('empty'); }
  }, 500);
})(); true;`;

const isFacebook = (url) => /^https:\/\/([\w-]+\.)?facebook\.com\//i.test(url);

function canLoad(url, embed, isTopFrame) {
  if (url.startsWith('about:') || url.startsWith('data:')) return true;
  if (!/^https?:\/\//i.test(url)) return false;
  if (embed === null || !isTopFrame) return true;
  return url === embed || url.startsWith(BASE_URL) || (isFacebook(embed) && isFacebook(url));
}

export function PostFrame({ embed, url, onFail, onEmpty }) {
  const direct = embed === null || isFacebook(embed);

  useEffect(() => {
    if (direct || embed === null) return;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), REACH_TIMEOUT_MS);
    fetch(embed, { signal: controller.signal })
      .catch(() => { if (active) onFail(); })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [direct, embed, onFail]);

  return (
    <WebView
      style={styles.web}
      source={direct ? { uri: embed ?? url } : { html: embedPage(embed), baseUrl: BASE_URL }}
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={(r) => canLoad(r.url, embed, r.isTopFrame ?? true)}
      injectedJavaScript={direct ? detectEmpty(embed === null) : undefined}
      onMessage={(e) => { if (direct && e.nativeEvent.data === 'empty') onEmpty(); }}
      setSupportMultipleWindows={false}
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      startInLoadingState
      renderLoading={() => <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.accent} size="large" />}
      onError={onFail}
    />
  );
}

const styles = StyleSheet.create({ web: { flex: 1 } });
