import { supabase } from "./supabase.js";


// =====================================================
// 基础变量
// =====================================================

let accessCode = "";

let portalData = null;


// =====================================================
// DOM
// =====================================================

const loginPanel =
  document.querySelector("#loginPanel");

const appPanel =
  document.querySelector("#appPanel");

const loginForm =
  document.querySelector("#loginForm");

const accessCodeInput =
  document.querySelector("#accessCode");

const loginMessage =
  document.querySelector("#loginMessage");

const logoutBtn =
  document.querySelector("#logoutBtn");
// =====================================================
// 兑换确认弹窗
// =====================================================

const redeemModal =
  document.querySelector(
    "#redeemModal"
  );

const redeemModalImage =
  document.querySelector(
    "#redeemModalImage"
  );

const redeemModalPlaceholder =
  document.querySelector(
    "#redeemModalPlaceholder"
  );

const redeemModalTitle =
  document.querySelector(
    "#redeemModalTitle"
  );

const redeemModalDescription =
  document.querySelector(
    "#redeemModalDescription"
  );

const redeemCurrentPoints =
  document.querySelector(
    "#redeemCurrentPoints"
  );

const redeemCost =
  document.querySelector(
    "#redeemCost"
  );

const redeemRemainingPoints =
  document.querySelector(
    "#redeemRemainingPoints"
  );

const redeemModalMessage =
  document.querySelector(
    "#redeemModalMessage"
  );

const confirmRedeemModal =
  document.querySelector(
    "#confirmRedeemModal"
  );

const cancelRedeemModal =
  document.querySelector(
    "#cancelRedeemModal"
  );

const closeRedeemModalBtn =
  document.querySelector(
    "#closeRedeemModal"
  );

let selectedReward = null;

let isRedeeming = false;


// =====================================================
// 页面初始化
// =====================================================

document.addEventListener(
  "DOMContentLoaded",
  () => {

    // 每次打开学生端默认显示登录页
    loginPanel?.classList.remove(
      "hidden"
    );

    appPanel?.classList.add(
      "hidden"
    );

  }
);


// =====================================================
// 登录
// =====================================================

loginForm?.addEventListener(
  "submit",
  async event => {

    event.preventDefault();

    const code =
      accessCodeInput.value.trim();


    if (!code) {

      showLoginMessage(
        "请输入学生PIN。"
      );

      return;

    }


    accessCode = code;


    showLoginMessage(
      "正在登录……"
    );


    const success =
      await loadStudentPortal();


    if (!success) {

      accessCode = "";

    }

  }
);


// =====================================================
// 登出
// =====================================================

logoutBtn?.addEventListener(
  "click",
  () => {

    sessionStorage.removeItem(
      "student_access_code"
    );

    accessCode = "";

    portalData = null;
    featured = 0;
    layout = 'stage';
    changeTab('store');

    appPanel.classList.add(
      "hidden"
    );

    loginPanel.classList.remove(
      "hidden"
    );

    accessCodeInput.value = "";

  }
);


// =====================================================
// 加载学生全部数据
// =====================================================

async function loadStudentPortal() {
  const requestedCode = accessCode;

  try {

    const { data, error } =
      await supabase.rpc(
        "student_portal_v3",
        {
          p_access_code:
            accessCode
        }
      ).abortSignal(AbortSignal.timeout(20000));
    if (requestedCode !== accessCode) return false;


    if (error) {
      throw error;
    }


    if (
      !data ||
      !data.student
    ) {

      showLoginMessage(
        "访问码错误或学生账号已停用。"
      );

      return false;

    }


    portalData = data;
    sessionStorage.setItem(
  "student_access_code",
  accessCode
);


    // 登录成功

    loginPanel.classList.add(
      "hidden"
    );

    appPanel.classList.remove(
      "hidden"
    );


    renderAll();


    return true;


  } catch (error) {

    console.error(
      "student_portal error:",
      error
    );

    showLoginMessage(
      `加载失败：${error.message}`
    );

    return false;

  }

}


// =====================================================
// 总渲染
// =====================================================

function renderAll() {
  renderInventory();

  renderStudent();

  renderNextReward();

  renderLeaderboard();

  renderExchangeHistory();

  renderPointRecords();

  renderRewards();

  renderMyRedemptions();

}


// =====================================================
// 学生信息
// =====================================================

const drawEntry = document.querySelector("#drawEntry");
const refreshShop = document.querySelector("#refreshShop");
refreshShop.onclick = async () => {
  refreshShop.disabled = drawEntry.disabled = true;
  refreshShop.textContent = "刷新中…";
  const success = await loadStudentPortal();
  refreshShop.textContent = success ? "已刷新" : "刷新失败，重试";
  refreshShop.disabled = false;
  if (portalData) renderInventory();
  if (success) setTimeout(() => { if (!refreshShop.disabled) refreshShop.textContent = "刷新权益"; }, 1800);
};
const drawDialog = document.querySelector("#drawDialog");
const drawStart = document.querySelector("#drawStart");
const drawClose = document.querySelector("#drawClose");
const drawResult = document.querySelector("#drawResult");
const wheel = document.querySelector("#wheel");
const prizes = [0, 1, 10, 15, 20, 30, 60];
const probabilities = [45, 40, 10, 3, 1.5, 0.45, 0.05];
const colors = ["#28252a","#b80f27","#087049","#e34635","#79455a","#d49239","#ffe169"];
const sectors = probabilities.map((chance,index) => {
  const start = probabilities.slice(0,index).reduce((sum,value) => sum + value, 0) * 3.6;
  return {start, end:start + chance * 3.6, center:start + chance * 1.8};
});

function renderInventory() {
  const gear = portalData.equipment;
  document.querySelector("#gear").innerHTML = gear.length
    ? gear.map(item => `<span>${escapeHtml(item.name)} × ${item.quantity}</span>`).join("")
    : "暂无永久装备";
  const effects = gear.filter(item => item.effect).map(item => item.name + " · " + item.effect);
  document.querySelector("#effects").textContent = "效果加成　" + (effects.join("\n") || "暂无");
  const count = portalData.draws.length;
  drawEntry.disabled = !count;
  const last = portalData.last_prize;
  document.querySelector("#drawHint").textContent =
    (count ? `可用 ${count} 次` : "您尚无可用技能") + (last == null ? "" : ` · 上次 ${last} 分`);
}

function buildWheel() {
  const repeat = (count, shape) => Array.from({length:count}, (_,index) =>
    `<g transform="rotate(${index*360/count})">${shape}</g>`).join('');
  const polar = angle => [133*Math.sin(angle*Math.PI/180), -133*Math.cos(angle*Math.PI/180)].join(' ');
  const wedges = sectors.map(({start,end,center},index) =>
    `<g><path d="M0 0L${polar(start)} A133 133 0 0 1 ${polar(end)}Z" fill="${colors[index]}"/>
      ${index < 3 ? `<g transform="rotate(${center}) translate(0 -96)" text-anchor="middle" fill="white">
      <text font-family="Dial,monospace" font-size="${index === 2 ? 27 : 39}" y="9">${prizes[index]}</text>
      <text y="23" font-size="9">${probabilities[index]}%</text></g>` : ''}</g>`).join('');
  wheel.innerHTML = `<defs>
    <linearGradient id="alloy" x2=".75" y2="1"><stop stop-color="#fff"/><stop offset=".25" stop-color="#9d6026"/><stop offset=".47" stop-color="#fff2bb"/><stop offset=".6" stop-color="#d6a04b"/><stop offset=".85" stop-color="#59310b"/><stop offset="1" stop-color="#ffd681"/></linearGradient>
    <radialGradient id="cut"><stop stop-color="#15080a"/><stop offset=".46" stop-color="#25070d" stop-opacity=".45"/><stop offset=".83" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#100508" stop-opacity=".42"/></radialGradient></defs>
    <circle r="159" fill="url(#alloy)"/><circle r="153" fill="#170c0a"/>
    ${repeat(72,'<rect x="-2.5" y="-150" width="5" height="8" rx="2" fill="#ffe5a1"/>')}
    <circle r="138" fill="url(#alloy)"/>${wedges}
    <circle r="133" fill="url(#cut)"/>${repeat(120,'<path d="M0 -131v4" stroke="white" opacity=".67"/>')}
    <circle r="65" fill="none" stroke="#fff" opacity=".26"/>
    ${repeat(36,'<path d="M0 -62v12" stroke="#c5f7e1" opacity=".65"/>')}
    <circle r="46" fill="url(#alloy)"/><circle r="41" fill="#201317"/>
    <path fill="url(#alloy)" d="M-29 -15h12l5 20 7-20h10l7 20 5-20h12L18 17H7L0-3l-7 20h-11Z"/>`;
  document.querySelector('#odds').innerHTML = prizes.map((value,index) =>
    `<div style="--gem:${colors[index]}"><b>${value} 分</b><span>${probabilities[index]}%</span></div>`).join('');
  document.querySelector('#detailBar').innerHTML = probabilities.slice(3).map((chance,index) =>
    `<i style="background:${colors[index+3]};width:${chance*20}%"></i>`).join('');
}

drawEntry.onclick = () => {
  buildWheel();
  drawDialog.classList.remove("revealed");
  wheel.style.transform = "rotate(0deg)";
  drawResult.textContent = `可用 ${portalData.draws.length} 次 · 每次消耗一次技能`;
  drawStart.disabled = false;
  drawStart.textContent = "开始抽奖";
  drawDialog.showModal();
};
drawClose.onclick = () => drawDialog.close();
drawDialog.oncancel = event => {
  if (drawClose.disabled) event.preventDefault();
};
drawStart.onclick = async () => {
  const ticket = portalData.draws[0];
  if (!ticket || drawStart.disabled) return;
  drawStart.disabled = drawClose.disabled = true;
  drawResult.textContent = "正在确认抽奖资格…";
  try {
    const { data: points, error } = await supabase.rpc("spin_shop_draw", {
      p_access_code: accessCode, p_redemption_id: ticket
    }).abortSignal(AbortSignal.timeout(15000));
    if (error || !prizes.includes(points)) throw error;
    portalData.draws.shift();
    portalData.last_prize = points;
    drawResult.textContent = "开奖中…";
    const index = prizes.indexOf(points);
    const angle = 2160 - sectors[index].center;
    const stop = `rotate(${angle}deg)`;
    drawDialog.classList.add("spinning");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && wheel.animate) {
      const motion = wheel.animate([
        {transform: "rotate(0deg)", easing:"cubic-bezier(.45,0,.7,1)", offset:0},
        {transform: "rotate(-12deg)", easing:"cubic-bezier(.16,.65,.29,1)", offset:.08},
        {transform: stop}
      ], {duration:4200});
      await motion.finished.catch(() => {});
    }
    drawDialog.classList.remove("spinning");
    wheel.style.transform = stop;
    document.querySelector("#odds").children[index].classList.add("selected");
    if (index >= 3) document.querySelector("#detailBar").children[index-3].classList.add("picked");
    drawDialog.classList.add("revealed");
    renderInventory();
    drawResult.textContent = points ? `获得 ${points} 积分，已入账！` : "本次抽中 0 积分";
    drawStart.textContent = "本次抽奖已完成";
    if (!await loadStudentPortal()) drawResult.textContent += " · 请重新登录同步余额";
  } catch {
    drawResult.textContent = "结果未确认，请重试或重新登录查看";
    drawStart.disabled = false;
    drawStart.textContent = "重试";
  } finally {
    drawClose.disabled = false;
  }
};

function renderStudent() {

  const student =
    portalData.student;


  document.querySelector(
    "#studentName"
  ).textContent =
    student.name;


  document.querySelector(
    "#studentClass"
  ).textContent =
    `${student.class_name} / ${student.student_number}号`;


  document.querySelector(
    "#currentPoints"
  ).textContent =
    formatPoints(
      student.current_points
    );


  document.querySelector(
    "#dailyAveragePoints"
  ).textContent =
    formatPoints(
      student.daily_average_points
    );

}


// =====================================================
// 下一个奖品
// =====================================================

function renderNextReward() {

  const container =
    document.querySelector(
      "#nextRewardContent"
    );


  const points =
    Number(
      portalData.student.current_points
    );


  const rewards =
  [...(portalData.rewards ?? [])]
    .sort(
      (a, b) =>
        Number(a.cost) -
        Number(b.cost)
    );


  if (!rewards.length) {

    container.innerHTML = `
      <p class="muted">
        目前还没有可兑换的奖品。
      </p>
    `;

    return;

  }


  // 找到第一个买不起的奖品

  const nextReward =
    rewards.find(
      reward =>
        Number(reward.cost) > points
    );


  // 已经可以买最贵的奖品

  if (!nextReward) {

    const mostExpensive =
      rewards[rewards.length - 1];

    container.innerHTML = `

      <div class="next-reward-complete">

        <strong>
          🎉 太棒了！
        </strong>

        <p>
          你已经可以兑换目前货架上的所有奖品！
        </p>

        <small>
          最高奖品：
          ${escapeHtml(
            mostExpensive.name
          )}
          ·
          ${formatPoints(
            mostExpensive.cost
          )} 分
        </small>

      </div>

    `;

    return;

  }


  const cost =
    Number(nextReward.cost);


  const difference =
    Math.max(
      0,
      cost - points
    );


  // 找这个奖品之前一个档位

  const previousReward =
    [...rewards]
      .reverse()
      .find(
        reward =>
          Number(reward.cost) <= points
      );


  const previousCost =
    previousReward
      ? Number(previousReward.cost)
      : 0;


  const range =
    Math.max(
      1,
      cost - previousCost
    );


  const progress =
    Math.min(
      100,
      Math.max(
        0,
        ((points - previousCost) / range)
        * 100
      )
    );


  container.innerHTML = `

    <div class="next-reward-info">

      <div>

        <strong>
          ${escapeHtml(
            nextReward.name
          )}
        </strong>

        <p>
          还差
          <b>
            ${formatPoints(difference)}
          </b>
          分就可以兑换
        </p>

      </div>

      <span class="next-reward-cost">
        ${formatPoints(cost)} 分
      </span>

    </div>


    <div class="progress-track">

      <div
        class="progress-fill"
        style="width:${progress}%"
      ></div>

    </div>


    <div class="next-reward-progress-text">

      当前
      ${formatPoints(points)}
      /
      ${formatPoints(cost)}
      分

    </div>

  `;

}


// =====================================================
// 排行榜
// =====================================================

function renderLeaderboard() {

  const container =
    document.querySelector(
      "#leaderboardList"
    );


  const list =
    portalData.leaderboard ?? [];


  if (!list.length) {

    container.innerHTML = `
      <p class="muted">
        暂无排行榜数据。
      </p>
    `;

    return;

  }


  container.innerHTML =
    list.map(item => `

      <div class="leaderboard-row">

        <span class="leaderboard-rank">
          ${getRankIcon(item.rank)}
        </span>

        <span class="leaderboard-name">
          第 ${item.rank} 名
        </span>

        <strong>
          ${formatPoints(
            item.current_points
          )}
        </strong>

      </div>

    `).join("");

}


// =====================================================
// 班级兑换动态
// =====================================================

function renderExchangeHistory() {

  const container =
    document.querySelector(
      "#exchangeHistory"
    );


  const list =
    portalData.exchange_history ?? [];


  if (!list.length) {

    container.innerHTML = `
      <p class="muted">
        暂无兑换记录。
      </p>
    `;

    return;

  }


  container.innerHTML = `

    <div class="exchange-scroll">

      ${list.map(item => `

        <div class="exchange-row">

          <span>
            ${escapeHtml(
              item.student_name
            )}
          </span>

          <span>
            使用
            <b>
              ${formatPoints(item.cost)}
            </b>
            积分
          </span>

          <span>
            兑换了
            <b>
              ${escapeHtml(
                item.reward_name
              )}
            </b>
          </span>

        </div>

      `).join("")}

    </div>

  `;

}


// =====================================================
// 积分明细
// =====================================================

function historyLabel(row) {
  const year = Number(row.academic_year_start_at_time?.slice(0, 4));
  return escapeHtml((row.class_name_at_time || "班级未记录") + " · " +
    (year ? year + "–" + (year + 1) + " 学年" : "学年未记录"));
}

function historyMore(container, kind, render) {
  const session = portalData;
  const rows = session[kind];
  const points = kind === "records";
  const flag = kind + "_more";
  if (!(session[flag] ?? (rows.length === (points ? 30 : 20)))) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ghost-btn small";
  button.textContent = "加载更早记录";
  container.append(button);
  button.onclick = async () => {
    button.disabled = true;
    button.textContent = "加载中…";
    const last = rows.at(-1);
    try {
      const {data, error} = await supabase.rpc("wells_history_page", {
        p_access_code: accessCode, p_kind: kind,
        p_before: points ? last.created_at : last.requested_at, p_id: last.id
      }).abortSignal(AbortSignal.timeout(15000));
      if (portalData !== session || !button.isConnected) return;
      if (error || !Array.isArray(data?.items)) throw new Error();
      rows.push(...data.items);
      session[flag] = data.has_more;
      const top = container.scrollTop;
      render();
      container.scrollTop = top;
    } catch {
      button.disabled = false;
      button.textContent = "加载失败，点击重试";
    }
  };
}

function renderPointRecords() {

  const container =
    document.querySelector(
      "#pointRecords"
    );


  const records =
    portalData.records ?? [];


  if (!records.length) {

    container.innerHTML = `
      <p class="muted">
        暂无积分记录。
      </p>
    `;

    return;

  }


  container.innerHTML =
    records.map(record => `

      <div class="point-record-row">

        <div>

          <strong>
            ${escapeHtml(getCategoryName(record.category))}${record.rule_name_at_time ? ` · ${escapeHtml(record.rule_name_at_time)}` : ["performance", "practice", "exam"].includes(record.category) ? " · 档位未保存" : ""}
          </strong>

          <small>
            ${escapeHtml(record.description ?? "")}${record.raw_score == null ? "" : ` · 原始成绩 ${escapeHtml(record.raw_score)}`} · ${escapeHtml(formatPointRecordTime(record.created_at, record.record_date))}
            <br>${historyLabel(record)}
          </small>

        </div>

        <strong class="${Number(record.points) < 0 ? "point-negative" : "point-positive"}">
          ${formatSignedPoints(
            record.points
          )}
        </strong>

      </div>

    `).join("");
  historyMore(container, "records", renderPointRecords);

}


// =====================================================
// 奖品货架
// =====================================================

const shelf = document.querySelector('#rewardShelf');
const controls = document.querySelector('#showControls');
const viewButtons = document.querySelectorAll('[data-layout]');
let featured = 0;
let layout = 'stage';

const rail = document.querySelector('#strip');
const nav = document.querySelector('#studentNav');
const noMotion = matchMedia('(prefers-reduced-motion: reduce)');
function changeTab(id) {
  if (id==='events') refreshFeed();
  nav.querySelectorAll('[data-go]').forEach(tab => tab.setAttribute('aria-pressed',tab.dataset.go===id));
  for (const panel of document.querySelectorAll('.ward')) panel.hidden = panel.id !== id;
  if (!noMotion.matches) document.getElementById(id).animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:250});
}
nav.addEventListener('click',event=>{
  const tab=event.target.closest('[data-go]');
  if (tab) changeTab(tab.dataset.go);
});
function showReward(step=0) {
  const cards=[...shelf.querySelectorAll('.reward-card')];
  const single=layout==='stage';
  controls.hidden=!single || cards.length<2;
  rail.hidden=controls.hidden;
  shelf.dataset.layout=layout;
  shelf.tabIndex=single ? 0 : -1;
  viewButtons.forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.layout===layout));
  if(!cards.length)return;
  featured=(featured+step+cards.length)%cards.length;
  cards.forEach((card,i)=>{
    card.hidden=single && i!==featured;
    if(!rail.children[i]){
      const title=card.querySelector('h4').textContent.trim();
      const button=document.createElement('button');
      button.type='button';
      button.title=title;
      button.setAttribute('aria-label',title);
      const img=card.querySelector('img');
      if(img){
        button.append(img.cloneNode());
        const mount=document.createElement('div');
        mount.className='artifact';
        img.before(mount);
        mount.append(img);
        if(title.includes('三菱概念签字笔')){
          const cut=()=>mount.classList.toggle('cutout',Math.abs(img.naturalWidth/img.naturalHeight-723/1189)<.002);
          img.addEventListener('load',cut);
          if(img.complete)cut();
        }
      }
      else button.textContent=i+1;
      button.onclick=()=>showReward(i-featured);
      rail.append(button);
      const heading=card.querySelector('h4');
      const split=title.indexOf('：');
      if(split>0){
        const badge=document.createElement('span');
        badge.className='kind';
        badge.textContent=title.slice(0,split);
        heading.before(badge);
        const rest=title.slice(split+1);
        heading.textContent=rest.split('（')[0];
        if(rest.includes('（')){
          const tag=document.createElement('small');
          tag.textContent=rest.slice(rest.indexOf('（')+1,-1);
          heading.after(tag);
        }
      }
    }
    rail.children[i].setAttribute('aria-pressed',i===featured);
  });
  const current=cards[featured];
  const tile=rail.children[featured];
  if(single)rail.scrollTo({left:tile.offsetLeft-(rail.clientWidth-tile.offsetWidth)/2,behavior:noMotion.matches?'instant':'smooth'});
  document.querySelector('#position').textContent=String(featured+1).padStart(2,'0')+' / '+cards.length;
  document.querySelector('#announce').textContent=tile.title;
  if(!single || noMotion.matches)return;
  const box=current.querySelector('.reward-image-box');
  const mount=box.querySelector('.artifact');
  if(mount) {
    mount.classList.remove('shimmer');
    void mount.offsetWidth;
    mount.classList.add('shimmer');
  }
  const sign=Math.sign(step)||1;
  box.getAnimations().forEach(a=>a.cancel());
  box.animate([
    {opacity:0,transform:'translate3d('+sign*120+'px,0,-160px) rotateY('+sign*38+'deg)',filter:'blur(9px)'},
    {opacity:1,transform:'translate3d('+sign*-6+'px,-3px,10px) rotateY(-3deg)',filter:'blur(0)',offset:.75},
    {opacity:1,transform:'none',filter:'none'}
  ],{duration:580,easing:'cubic-bezier(.16,.73,.28,1)'});
  current.querySelector('.reward-card-body').animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:400});
}
shelf.addEventListener('pointermove',e=>{
  if(layout!=='stage'||e.pointerType!=='mouse'||noMotion.matches)return;
  const rect=shelf.getBoundingClientRect();
  shelf.style.setProperty('--yaw',((e.clientX-rect.left)/rect.width-.5)*19+'deg');
  shelf.style.setProperty('--pitch',(.5-(e.clientY-rect.top)/rect.height)*12+'deg');
});
shelf.addEventListener('pointerleave',()=>{
  shelf.style.removeProperty('--yaw');
  shelf.style.removeProperty('--pitch');
});

viewButtons.forEach(button => button.onclick = () => {
  layout = button.dataset.layout;
  showReward();
});
controls.querySelectorAll('button').forEach(button => button.onclick = () => showReward(Number(button.value)));
shelf.closest('section').addEventListener('keydown', event => {
  if (layout !== 'stage' || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  if (shelf.contains(event.target)) shelf.focus({preventScroll:true});
  showReward(event.key === 'ArrowLeft' ? -1 : 1);
});
let startTouch;
shelf.addEventListener('touchstart', event => {
  startTouch = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
shelf.addEventListener('touchend', event => {
  if (!startTouch || layout !== 'stage') return;
  const end = event.changedTouches[0];
  const distance = end.clientX - startTouch.clientX;
  if (Math.abs(distance) > Math.max(46, Math.abs(end.clientY - startTouch.clientY)*1.4))
    showReward(distance < 0 ? 1 : -1);
  startTouch = null;
}, {passive:true});

function renderRewards() {
  controls.hidden = true;
  rail.replaceChildren();

  const container =
    document.querySelector(
      "#rewardShelf"
    );


  const rewards =
    portalData.rewards ?? [];


  if (!rewards.length) {

    container.innerHTML = `
      <p class="muted">
        暂无可兑换奖品。
      </p>
    `;

    return;

  }


  const points =
    Number(
      portalData.student.current_points
    );


  container.innerHTML =
    rewards.map((reward, index) => {

      const cost =
        Number(reward.cost);

      const canRedeem =
        points >= cost;

      const description = String(
        reward.description ?? ""
      )
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .map(line => line.trim())
        .join("\n")
        .trim();

      const descriptionId =
        `reward-description-${index}`;


      return `

        <div class="reward-card">

          <div class="reward-image-box">

            ${
              reward.image_url

                ? `

                  <img
                    src="${escapeHtml(
                      reward.image_url
                    )}"
                    alt="${escapeHtml(
                      reward.name
                    )}"
                  >

                `

                : `

                  <div
                    class="reward-placeholder"
                  >
                    🎁
                  </div>

                `
            }

          </div>


          <div class="reward-card-body">

            <h4>
              ${escapeHtml(
                reward.name
              )}
            </h4>


            <p
              id="${descriptionId}"
              class="reward-description"
            >${escapeHtml(description)}</p>

            ${
              description
                ? `
                  <button
                    class="reward-description-toggle"
                    type="button"
                    data-description-toggle
                    aria-expanded="false"
                    aria-controls="${descriptionId}"
                  >
                    展开查看
                  </button>
                `
                : ""
            }


            <div class="reward-card-bottom">

              <strong>
                ${formatPoints(cost)}
                分
              </strong>


              <button
                class="primary-btn small"
                data-redeem="${reward.id}"
                ${canRedeem ? "" : "disabled"}
              >

                ${
                  canRedeem
                    ? "申请兑换"
                    : `还差 ${formatPoints(
                        cost - points
                      )} 分`
                }

              </button>

            </div>

          </div>

        </div>

      `;

    }).join("");


  showReward();

  container
    .querySelectorAll(
      "[data-description-toggle]"
    )
    .forEach(button => {

      button.addEventListener(
        "click",
        () => {

          const description =
            document.getElementById(
              button.getAttribute(
                "aria-controls"
              )
            );

          if (!description) return;

          const expanded =
            description.classList.toggle(
              "expanded"
            );

          button.setAttribute(
            "aria-expanded",
            String(expanded)
          );

          button.textContent =
            expanded
              ? "收起描述"
              : "展开查看";

        }
      );

    });


  // 绑定兑换按钮

  container
    .querySelectorAll(
      "[data-redeem]"
    )
    .forEach(button => {

      button.addEventListener(
        "click",
        () => {

          const rewardId =
            Number(
              button.dataset.redeem
           );

          const reward =
            portalData.rewards.find(
              item =>
                item.id === rewardId
            );

           if (!reward) return;

           openRedeemModal(
             reward
           );

         }
       );

    });

}


// =====================================================
// 我的兑换
// =====================================================

function renderMyRedemptions() {

  const container =
    document.querySelector(
      "#myRedemptions"
    );


  const list =
    portalData.my_redemptions ?? [];


  if (!list.length) {

    container.innerHTML = `
      <p class="muted">
        还没有兑换申请。
      </p>
    `;

    return;

  }


  container.innerHTML =
    list.map(item => `

      <div class="redemption-row">

        <div>

          <strong>
            ${escapeHtml(
              item.reward_name
            )}
          </strong>

          <small>
            ${formatPoints(
              item.cost
            )} 分 ·
            ${formatRedemptionStatus(
              item.status
            )}
            <br>${historyLabel(item)}
          </small>

        </div>

        <span>
          ${escapeHtml(formatPointRecordTime(item.requested_at))}
        </span>

      </div>

    `).join("");
  historyMore(container, "my_redemptions", renderMyRedemptions);

}


// =====================================================
// 申请兑换
// =====================================================

// =====================================================
// 确认兑换
// =====================================================

async function requestReward() {

  if (!selectedReward) {
    return;
  }


  if (isRedeeming) {
    return;
  }


  const reward =
    selectedReward;


  const points =
    Number(
      portalData.student.current_points
    );


  const cost =
    Number(reward.cost);


  // 再检查一次积分
  // 防止打开弹窗后积分发生变化
  if (points < cost) {

    redeemModalMessage.textContent =
      `积分不足，还差 ${formatPoints(
        cost - points
      )} 分。`;

    return;

  }


  isRedeeming = true;


  confirmRedeemModal.disabled =
    true;

  cancelRedeemModal.disabled =
    true;


  confirmRedeemModal.textContent =
    "提交中……";


  redeemModalMessage.textContent =
    "";


  try {

    const {
      data,
      error
    } = await supabase.rpc(
      "request_reward",
      {
        p_access_code:
          accessCode,

        p_reward_id:
          reward.id
      }
    );


    if (error) {
      throw error;
    }


    if (!data?.success) {

      redeemModalMessage.textContent =
        data?.message ??
        "申请失败。";

      isRedeeming = false;

      confirmRedeemModal.disabled =
        false;

      cancelRedeemModal.disabled =
        false;

      confirmRedeemModal.textContent =
        "确认申请";

      return;

    }


    // 关闭弹窗
    redeemModal.classList.add(
      "hidden"
    );

    document.body.classList.remove(
      "modal-open"
    );


    selectedReward = null;


    await schoolMessage(
      data.message ??
      "兑换申请已提交，等待老师审核。"
    );


    // 重新读取所有学生数据
    await loadStudentPortal();


  } catch (error) {

    console.error(
      "request_reward error:",
      error
    );


    redeemModalMessage.textContent =
      `申请失败：${error.message}`;


    isRedeeming = false;

    confirmRedeemModal.disabled =
      false;

    cancelRedeemModal.disabled =
      false;

    confirmRedeemModal.textContent =
      "确认申请";

  }

}


// =====================================================
// 工具函数
// =====================================================

function formatPoints(
  value
) {

  const number =
    Number(value ?? 0);


  return number
    .toFixed(1)
    .replace(
      /\.0$/,
      ""
    );

}


function formatSignedPoints(
  value
) {

  const number =
    Number(value ?? 0);

  const sign =
    number > 0
      ? "+"
      : number < 0
        ? "−"
        : "";

  return `${sign}${formatPoints(Math.abs(number))}`;

}


function getRankIcon(
  rank
) {

  if (rank === 1) return "🥇";

  if (rank === 2) return "🥈";

  if (rank === 3) return "🥉";

  return `#${rank}`;

}


function getCategoryName(
  category
) {

  const map = {

    performance:
      "课堂表现",

    practice:
      "作业练习",

    punishment:
      "惩罚分",

    special_reward:
      "特殊奖励",

    exam:
      "考试成绩"

  };


  return (
    map[category] ??
    "积分奖励"
  );

}


function formatRedemptionStatus(
  status
) {

  const map = {

    pending:
      "等待老师确认",

    approved:
      "兑换成功",

    rejected:
      "申请未通过"

  };


  return (
    map[status] ??
    status
  );

}


function formatDateTime(
  value
) {

  if (!value) return "";

  const date =
    new Date(value);


  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "";
  }


  return date.toLocaleString(
    "zh-CN",
    {
      month: "numeric",
      day: "numeric",

      hour: "2-digit",
      minute: "2-digit"
    }
  );

}

function formatPointRecordTime(createdAt, recordDate) {
  const date = new Date(createdAt);
  return Number.isNaN(date.getTime())
    ? String(recordDate ?? "时间未记录")
    : date.toLocaleString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}


function escapeHtml(
  value
) {

  return String(
    value ?? ""
  )

    .replace(
      /&/g,
      "&amp;"
    )

    .replace(
      /</g,
      "&lt;"
    )

    .replace(
      />/g,
      "&gt;"
    )

    .replace(
      /"/g,
      "&quot;"
    )

    .replace(
      /'/g,
      "&#039;"
    );

}


function showLoginMessage(
  message
) {

  if (!loginMessage) return;

  loginMessage.textContent =
    message;

}
// =====================================================
// 兑换确认弹窗控制
// =====================================================

function openRedeemModal(
  reward
) {

  if (!reward) return;


  selectedReward = reward;

  isRedeeming = false;


  const points =
    Number(
      portalData.student.current_points
    );

  const cost =
    Number(reward.cost);

  const remaining =
    points - cost;


  redeemModalTitle.textContent =
    reward.name ?? "奖品";


  redeemModalDescription.textContent =
    reward.description ?? "";


  redeemCurrentPoints.textContent =
    formatPoints(points);


  redeemCost.textContent =
    formatPoints(cost);


  redeemRemainingPoints.textContent =
    formatPoints(remaining);


  redeemModalMessage.textContent =
    "";


  confirmRedeemModal.disabled =
    false;

  confirmRedeemModal.textContent =
    "确认申请";


  if (reward.image_url) {

    redeemModalImage.src =
      reward.image_url;

    redeemModalImage.alt =
      reward.name ?? "奖品";

    redeemModalImage.classList.remove(
      "hidden"
    );

    redeemModalPlaceholder.classList.add(
      "hidden"
    );

  } else {

    redeemModalImage.src = "";

    redeemModalImage.classList.add(
      "hidden"
    );

    redeemModalPlaceholder.classList.remove(
      "hidden"
    );

  }


  redeemModal.classList.remove(
    "hidden"
  );


  // 防止打开弹窗后背景页面继续滚动
  document.body.classList.add(
    "modal-open"
  );

}



function closeRedeemModal() {

  if (isRedeeming) return;


  redeemModal.classList.add(
    "hidden"
  );


  document.body.classList.remove(
    "modal-open"
  );


  selectedReward = null;

}
cancelRedeemModal?.addEventListener(
  "click",
  closeRedeemModal
);


closeRedeemModalBtn?.addEventListener(
  "click",
  closeRedeemModal
);


document
  .querySelector(
    "[data-close-redeem-modal]"
  )
  ?.addEventListener(
    "click",
    closeRedeemModal
);


document.addEventListener(
  "keydown",
  event => {

    if (
      event.key === "Escape" &&
      !redeemModal.classList.contains(
        "hidden"
      )
    ) {

      closeRedeemModal();

    }

  }
);
confirmRedeemModal?.addEventListener(
  "click",
  requestReward
);

function schoolMessage(message, confirmAction = false) {
  return new Promise(resolve => {
    const panel = document.createElement('dialog');
    panel.className = 'school-note';
    panel.setAttribute('aria-labelledby','noticeHeading');
    panel.setAttribute('aria-describedby','noticeBody');
    panel.innerHTML = `<h2 id="noticeHeading"></h2><p id="noticeBody"></p>
      <form method="dialog"><button class="ghost-btn" value="cancel" autofocus>取消</button>
      <button class="primary-btn" value="accept">确定</button></form>`;
    panel.querySelector('h2').textContent = confirmAction ? '确认操作' : '操作提示';
    panel.querySelector('p').textContent = message;
    if (!confirmAction) panel.querySelector('.ghost-btn').remove();
    panel.addEventListener('close', () => {
      panel.remove();
      resolve(panel.returnValue === 'accept');
    }, {once:true});
    document.body.append(panel);
    panel.showModal();
  });
}

function schoolConfirm(message) {
  return schoolMessage(message, true);
}

const feed = document.getElementById('exchangeHistory');
const feedRefresh = document.getElementById('feedRefresh');
const feedStatus = document.getElementById('feedStatus');
feedRefresh.onclick = refreshFeed;
async function refreshFeed() {
  if (!portalData || feedRefresh.disabled) return;
  const session = portalData;
  feedRefresh.disabled = true;
  feedStatus.textContent = '正在更新班级动态…';
  try {
    const {data,error} = await supabase.rpc('student_portal_v3',{p_access_code:accessCode})
      .abortSignal(AbortSignal.timeout(15000));
    if (portalData !== session) return;
    if (error || !data?.student || !Array.isArray(data.exchange_history)) throw new Error();
    session.exchange_history = data.exchange_history;
    renderExchangeHistory();
    feedStatus.textContent = '本班本学年最近 30 笔已通过的兑换';
  } catch {
    if (session === portalData) feedStatus.textContent = '未能更新班级动态，请重试';
  } finally {
    feedRefresh.disabled = false;
  }
}
feed.tabIndex = 0;
feed.setAttribute('aria-label','班级兑换动态列表');
let scrollTimer;
let feedVisible = false;
let interacting = false;
function scheduleFeed(delay = 1800) {
  clearTimeout(scrollTimer);
  if (!feedVisible || interacting || noMotion.matches || document.hidden) return;
  const limit = feed.scrollHeight - feed.clientHeight;
  if (limit <= 1) return;
  scrollTimer = setTimeout(() => {
    if (feed.scrollTop >= limit - 1) {
      feed.scrollTop = 0;
      scheduleFeed();
    } else {
      feed.scrollTop += 1;
      scheduleFeed(feed.scrollTop >= limit - 1 ? 2200 : 45);
    }
  },delay);
}
new IntersectionObserver(([entry]) => {
  feedVisible = entry.isIntersecting;
  scheduleFeed();
}).observe(feed);
new ResizeObserver(() => scheduleFeed()).observe(feed);
new MutationObserver(() => {
  feed.scrollTop = 0;
  scheduleFeed();
}).observe(feed,{childList:true});
for (const type of ['mouseenter','focus','touchstart']) {
  feed.addEventListener(type,()=>{interacting=true;clearTimeout(scrollTimer)}, {passive:true});
}
for (const type of ['mouseleave','blur','touchend','touchcancel']) {
  feed.addEventListener(type,()=>{interacting=feed.matches(':focus') || (matchMedia('(hover:hover)').matches && feed.matches(':hover'));scheduleFeed()}, {passive:true});
}
noMotion.addEventListener('change',()=>scheduleFeed());
document.addEventListener('visibilitychange',()=>scheduleFeed());
