// 모바일 미리보기(테스트용에만). 주소 끝이 #mobile이면 게임 대신 휴대폰 틀을 그리고, 그 안에 같은 게임(index.html)을 띄움
// 뒤에 오는 게임 화면 코드는 plaintext로 막아 이 창에서는 돌지 않게 함
// 휴대폰 틀 안의 게임은 바깥 창의 신호(claude.hot)를 못 받으므로 CGPHONE을 보고 바로 시작함
try { window.CGPHONE = window.frameElement?.id === 'game'; } catch (e) {}
// 휴대폰에는 자리를 차지하는 스크롤 막대가 없어서, 틀 안에서도 숨겨야 폭이 똑같음(굴리기는 그대로 됨)
if (window.CGPHONE) document.head.insertAdjacentHTML('beforeend', '<style>*{scrollbar-width:none!important}::-webkit-scrollbar{display:none!important}</style>');
if (location.hash === '#mobile' && !window.CGPHONE) {
  document.write('<plaintext hidden>');
  addEventListener('DOMContentLoaded', () => {
    document.title = '모바일 미리보기';
    document.head.querySelectorAll('link[rel=stylesheet]').forEach(e => e.remove());
    document.head.insertAdjacentHTML('beforeend', `<style>
*{box-sizing:border-box;min-width:0}html,body{margin:0;height:100%;overflow:hidden}
body{display:flex;flex-direction:column;background:#fff1e2;color:#2b1a0c;font:15px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;word-break:keep-all}
header{flex:none;background:#f0741a;padding:8px 14px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px}
h1{font-size:19px;margin:0;line-height:1.2}nav{display:flex;flex-wrap:wrap;gap:6px}
button{font:inherit;font-weight:700;min-height:40px;padding:0 13px;border:2px solid #2b1a0c;border-radius:11px;background:#fff;color:#2b1a0c;cursor:pointer}
button[aria-pressed=true]{background:#2b1a0c;color:#fff}button:focus-visible{outline:3px solid #fff}
main{flex:1;min-height:0;overflow:auto;display:flex;padding:12px}
#fit{margin:auto;flex:none}#phone{transform-origin:0 0;width:max-content;padding:11px;border-radius:32px;background:#15110e}
iframe{display:block;border:0;border-radius:21px;background:#fff}
p{flex:none;margin:0;padding:6px 14px 10px;text-align:center}
</style>`);
    document.body.insertAdjacentHTML('beforeend', `<header><h1>모바일 미리보기 (테스트용)</h1><nav aria-label="휴대폰 크기"><button id="v1" data-w="390" data-h="664">아이폰 세로</button><button id="v2" data-w="360" data-h="553">작은 휴대폰</button><button id="v3" data-w="844" data-h="390">아이폰 가로</button><button id="again">새로고침</button></nav></header>
<main><div id="fit"><div id="phone"><iframe id="game" name="cgphone" title="말랑말랑 차트게임 테스트용" allow="fullscreen; clipboard-write" src="index.html"></iframe></div></div></main>
<p>화면 크기만 휴대폰과 같아요. 손가락 확대나 아이폰에서만 생기는 문제는 진짜 아이폰에서 봐야 해요.</p>`);
    const q = s => document.querySelector(s), bs = [...document.querySelectorAll('button[data-w]')], f = q('#game'), m = q('main'); let now;
    // 창이 낮으면 휴대폰 전체가 보이게 줄여서 보여 줌(게임 안의 크기는 그대로)
    const fit = () => { const W = +now.dataset.w + 22, H = +now.dataset.h + 22, k = Math.max(.6, Math.min(1, (m.clientWidth - 24) / W, (m.clientHeight - 24) / H)); q('#phone').style.transform = `scale(${k})`; q('#fit').style.width = W * k + 'px'; q('#fit').style.height = H * k + 'px'; };
    const pick = b => { now = b; bs.forEach(x => x.setAttribute('aria-pressed', x === b)); f.style.width = b.dataset.w + 'px'; f.style.height = b.dataset.h + 'px'; try { localStorage.setItem('cgt.mob', b.id); } catch (e) {} fit(); };
    bs.forEach(b => b.onclick = () => pick(b)); addEventListener('resize', fit);
    q('#again').onclick = () => { f.src = 'index.html'; };
    let id = 'v1'; try { id = localStorage.getItem('cgt.mob') || id; } catch (e) {} pick(bs.find(b => b.id === id) || bs[0]);
  });
}
