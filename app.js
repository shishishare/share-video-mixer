var ACCOUNTS = {
  "try3": { pass: "123456", type: "count", maxCount: 3, label: "3次体验版" },
  "day3": { pass: "123456", type: "days", maxDays: 3, label: "3天体验版" },
  "vip888": { pass: "888888", type: "permanent", label: "永久授权版" }
};

var currentUser = null;
var memoryStore = {};

function getRecord(username) {
  try {
    var raw = window.localStorage.getItem("vm_auth_" + username);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return memoryStore[username] || null;
}

function saveRecord(username, data) {
  memoryStore[username] = data;
  try {
    window.localStorage.setItem("vm_auth_" + username, JSON.stringify(data));
  } catch (e) {}
}

function doLogin() {
  var u = (document.getElementById("accUser").value || "").trim();
  var p = (document.getElementById("accPass").value || "").trim();
  var errEl = document.getElementById("loginErr");
  var cfg = ACCOUNTS[u];

  if (!cfg || cfg.pass !== p) {
    errEl.textContent = "账号或密码错误，请检查输入。";
    errEl.style.display = "block";
    return;
  }

  var rec = getRecord(u) || { usedCount: 0, firstLogin: Date.now() };

  if (cfg.type === "count" && rec.usedCount >= cfg.maxCount) {
    errEl.textContent = "该账号（" + cfg.maxCount + "次试用）已用完，登录已失效。";
    errEl.style.display = "block";
    return;
  }

  if (cfg.type === "days") {
    var elapsedDays = (Date.now() - rec.firstLogin) / (1000 * 60 * 60 * 24);
    if (elapsedDays > cfg.maxDays) {
      errEl.textContent = "该账号（" + cfg.maxDays + "天试用期）已过期，登录已失效。";
      errEl.style.display = "block";
      return;
    }
  }

  saveRecord(u, rec);
  currentUser = u;
  document.getElementById("loginModal").style.display = "none";
  updateBadge();
}

function updateBadge() {
  var cfg = ACCOUNTS[currentUser];
  var rec = getRecord(currentUser);
  var text = currentUser + " · " + cfg.label;
  if (cfg.type === "count") text += "（剩余 " + (cfg.maxCount - rec.usedCount) + " 次）";
  if (cfg.type === "days") {
    var leftHours = Math.max(0, Math.ceil(cfg.maxDays * 24 - (Date.now() - rec.firstLogin) / 3600000));
    text += "（剩余约 " + leftHours + " 小时）";
  }
  document.getElementById("accountStatusBadge").textContent = text;
}

document.getElementById("loginSubmitBtn").onclick = doLogin;
document.getElementById("logoutBtn").onclick = function() { location.reload(); };

var tracks = [
  { id: 1, name: "轨道 01", files: [] },
  { id: 2, name: "轨道 02", files: [] },
  { id: 3, name: "轨道 03", files: [] },
  { id: 4, name: "轨道 04", files: [] }
];
var trackSeed = 5;

document.getElementById("addTrackBtn").onclick = function() {
  var num = trackSeed < 10 ? "0" + trackSeed : "" + trackSeed;
  tracks.push({ id: trackSeed, name: "轨道 " + num, files: [] });
  trackSeed++;
  renderTracks();
};

function removeTrack(index) {
  if (tracks.length <= 2) { alert("至少需要保留 2 组轨道！"); return; }
  tracks.splice(index, 1);
  renderTracks();
}

function moveTrack(index, dir) {
  var target = index + dir;
  if (target < 0 || target >= tracks.length) return;
  var temp = tracks[index];
  tracks[index] = tracks[target];
  tracks[target] = temp;
  renderTracks();
}

function renderTracks() {
  var container = document.getElementById("tracksContainer");
  container.innerHTML = "";
  for (var i = 0; i < tracks.length; i++) {
    (function(idx) {
      var t = tracks[idx];
      var box = document.createElement("div");
      box.className = "track-box";

      var tagsHtml = "";
      for (var j = 0; j < t.files.length; j++) {
        var code = ("000" + (j + 1)).slice(-3);
        tagsHtml += '<span class="file-tag">' + code + '_' + t.files[j].name + '</span>';
      }

      box.innerHTML =
        '<div class="track-header">' +
          '<span>' + t.name + '（' + t.files.length + '个片段）</span>' +
          '<div class="track-actions">' +
            '<button type="button" class="btn-mini" id="left_' + t.id + '">←</button>' +
            '<button type="button" class="btn-mini" id="right_' + t.id + '">→</button>' +
            '<button type="button" class="btn-mini btn-del" id="del_' + t.id + '">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="upload-area" id="up_' + t.id + '">' +
          '<div class="track-hint">点击批量选择视频文件（自动按顺序编号）</div>' +
          '<input type="file" id="file_' + t.id + '" multiple accept="video/*" style="display:none">' +
        '</div>' +
        '<div class="file-tags">' + tagsHtml + '</div>';

      container.appendChild(box);

      document.getElementById("left_" + t.id).onclick = function() { moveTrack(idx, -1); };
      document.getElementById("right_" + t.id).onclick = function() { moveTrack(idx, 1); };
      document.getElementById("del_" + t.id).onclick = function() { removeTrack(idx); };
      document.getElementById("up_" + t.id).onclick = function() { document.getElementById("file_" + t.id).click(); };
      document.getElementById("file_" + t.id).onchange = function(e) {
        var chosen = Array.prototype.slice.call(e.target.files);
        for (var k = 0; k < chosen.length; k++) {
          if (chosen[k].size > 150 * 1024 * 1024) {
            alert("文件 " + chosen[k].name + " 超过 150MB，已跳过。");
            continue;
          }
          t.files.push(chosen[k]);
        }
        renderTracks();
      };
    })(i);
  }

  var names = [];
  var totalCombos = 1;
  var allHaveFiles = tracks.length > 0;
  for (var m = 0; m < tracks.length; m++) {
    names.push(tracks[m].name);
    if (tracks[m].files.length === 0) allHaveFiles = false;
    else totalCombos *= tracks[m].files.length;
  }
  document.getElementById("orderPreview").value = names.join("  →  ");
  document.getElementById("comboCountPreview").value = (allHaveFiles ? totalCombos : 0) + " 个视频组合";
}
renderTracks();

var ffmpegInstance = null;
var outputZipBlob = null;

function cartesian(arrays) {
  return arrays.reduce(function(a, b) {
    var res = [];
    a.forEach(function(d) {
      b.forEach(function(e) { res.push(d.concat([e])); });
    });
    return res;
  }, [[]]);
}

async function loadFFmpegWithFallback(statusText) {
  if (ffmpegInstance && ffmpegInstance.isLoaded()) return;
  var createFFmpeg = FFmpeg.createFFmpeg;

  var coreCandidates = [
    "https://npmmirror.com",
    "https://elemecdn.com",
    new URL("./ffmpeg-core.js", window.location.href).href
  ];

  var lastErr = null;
  for (var idx = 0; idx < coreCandidates.length; idx++) {
    try {
      statusText.textContent = "正在高速加载本地合成核心（线路 " + (idx + 1) + "/" + coreCandidates.length + "，首次约需 3~8 秒）...";
      ffmpegInstance = createFFmpeg({
        log: false,
        mainName: "main",
        corePath: coreCandidates[idx]
      });
      await ffmpegInstance.load();
      return;
    } catch (e) {
      console.warn("线路 " + (idx + 1) + " 加载失败，自动切换下一线路:", e);
      lastErr = e;
    }
  }
  throw lastErr || new Error("所有引擎线路均加载失败，请检查网络连接");
}

document.getElementById("startBtn").onclick = async function() {
  if (typeof FFmpeg === "undefined" || typeof JSZip === "undefined") {
    alert("基础脚本尚未加载完毕，请稍等 3 秒后再试！");
    return;
  }
  var cfg = ACCOUNTS[currentUser];
  var rec = getRecord(currentUser);
  if (cfg && cfg.type === "count" && rec.usedCount >= cfg.maxCount) {
    alert("您的试用次数已用完，无法继续合成！");
    return;
  }
  for (var x = 0; x < tracks.length; x++) {
    if (tracks[x].files.length === 0) {
      alert("请确保每一个轨道都至少上传了 1 个视频片段！");
      return;
    }
  }

  var btn = document.getElementById("startBtn");
  var banner = document.getElementById("statusBanner");
  var statusText = document.getElementById("statusText");
  var dlBtn = document.getElementById("downloadBtn");
  btn.disabled = true;
  dlBtn.style.display = "none";
  banner.className = "status-banner status-running";

  try {
    await loadFFmpegWithFallback(statusText);

    var fetchFile = FFmpeg.fetchFile;
    statusText.textContent = "引擎就绪！正在读取素材至高速缓存...";
    var trackVirtualPaths = [];
    for (var tIdx = 0; tIdx < tracks.length; tIdx++) {
      var paths = [];
      for (var fIdx = 0; fIdx < tracks[tIdx].files.length; fIdx++) {
        var code = ("000" + (fIdx + 1)).slice(-3);
        var vName = "t" + tIdx + "_" + code + ".mp4";
        ffmpegInstance.FS("writeFile", vName, await fetchFile(tracks[tIdx].files[fIdx]));
        paths.push({ vName: vName, code: code });
      }
      trackVirtualPaths.push(paths);
    }

    var combos = cartesian(trackVirtualPaths);
    var ext = document.getElementById("outputFormat").value;
    var zip = new JSZip();

    for (var i = 0; i < combos.length; i++) {
      var combo = combos[i];
      var outName = combo.map(function(item) { return item.code; }).join("_") + "." + ext;
      var pct = Math.round(((i + 1) / combos.length) * 100);

      statusText.textContent = "正在本地合并中（" + (i + 1) + " / " + combos.length + "）...";
      document.getElementById("currentDetail").textContent = "当前输出：" + outName;
      document.getElementById("progressFill").style.width = pct + "%";
      document.getElementById("progressPercent").textContent = pct + "%";

      var listContent = combo.map(function(item) { return "file '" + item.vName + "'"; }).join("\n");
      ffmpegInstance.FS("writeFile", "list.txt", listContent);

      await ffmpegInstance.run("-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", outName);

      var data = ffmpegInstance.FS("readFile", outName);
      zip.file(outName, data.buffer);
      ffmpegInstance.FS("unlink", outName);
    }

    statusText.textContent = "正在打包 ZIP 压缩文件...";
    outputZipBlob = await zip.generateAsync({ type: "blob" });

    if (cfg && cfg.type === "count") {
      rec.usedCount += 1;
      saveRecord(currentUser, rec);
      updateBadge();
    }

    banner.className = "status-banner status-done";
    statusText.textContent = "全部 " + combos.length + " 个视频合成完成！";
    document.getElementById("currentDetail").textContent = "处理状态：已完成";
    dlBtn.style.display = "block";
  } catch (err) {
    console.error(err);
        banner.className = "status-banner";
    statusText.textContent = "合成异常：" + (err.message || "网络或视频编码异常，请重试。");
  } finally {
    btn.disabled = false;
  }
};

document.getElementById("downloadBtn").onclick = function() {
  if (!outputZipBlob) return;
  var url = URL.createObjectURL(outputZipBlob);
  var a = document.createElement("a");
  a.href = url;
  a.download = "批量合成视频_" + new Date().getTime() + ".zip";
  a.click();
  URL.revokeObjectURL(url);
};

