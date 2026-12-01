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

var currentBatchBlob = null;
var currentBatchFilename = null;
var pendingBatchResolve = null;
var pendingBatchDownloadStarted = false;
var currentBatchUrl = null;
var batchSequence = 1;
var ZIP_TARGET_BYTES = 500 * 1024 * 1024;
var ZIP_WARN_BYTES = 1024 * 1024 * 1024;

function cartesian(arrays) {
  return arrays.reduce(function(a, b) {
    var res = [];
    a.forEach(function(d) {
      b.forEach(function(e) { res.push(d.concat([e])); });
    });
    return res;
  }, [[]]);
}

function setTaskProgress(percent, detail) {
  var value = Math.max(0, Math.min(100, Math.round(percent)));
  document.getElementById("progressFill").style.width = value + "%";
  document.getElementById("progressPercent").textContent = value + "%";
  if (detail) document.getElementById("currentDetail").textContent = detail;
}

function downloadCurrentBatch() {
  var button = document.getElementById("downloadBtn");
  if (currentBatchBlob) {
    var blob = currentBatchBlob;
    var filename = currentBatchFilename || ("批量合成视频_" + String(batchSequence).padStart(3, "0") + ".zip");
    currentBatchUrl = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = currentBatchUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    currentBatchBlob = null;
    currentBatchFilename = null;
    pendingBatchDownloadStarted = true;
    button.textContent = "下载完成后，点击此处继续下一包";
    document.getElementById("statusText").textContent = "浏览器已开始下载 " + filename + "；请等待下载完成，再点击下方按钮继续。";
    return;
  }
  if (pendingBatchResolve && pendingBatchDownloadStarted) {
    if (currentBatchUrl) {
      URL.revokeObjectURL(currentBatchUrl);
      currentBatchUrl = null;
    }
    pendingBatchDownloadStarted = false;
    button.style.display = "none";
    button.textContent = "下载 ZIP 分包";
    var resume = pendingBatchResolve;
    pendingBatchResolve = null;
    resume();
  }
}

document.getElementById("downloadBtn").onclick = downloadCurrentBatch;

function waitForFallbackDownload(blob, filename, batchNo, fileCount) {
  return new Promise(function(resolve) {
    currentBatchFilename = filename;
    currentBatchBlob = blob;
    pendingBatchResolve = resolve;
    pendingBatchDownloadStarted = false;
    var button = document.getElementById("downloadBtn");
    button.textContent = "下载第 " + batchNo + " 包 ZIP";
    button.style.display = "block";
    document.getElementById("statusText").textContent = "第 " + batchNo + " 包已打包（" + fileCount + " 个视频），点击下方按钮下载；下载完成后再次点击继续";
    document.getElementById("currentDetail").textContent = "待保存文件：" + filename + "（" + fileCount + " 个视频）";
  });
}

function streamZipToWritable(zip, writable, batchNo, fileCount, totalFiles, alreadyPacked) {
  return new Promise(function(resolve, reject) {
    var stream = zip.generateInternalStream({
      type: "uint8array",
      streamFiles: true,
      compression: "STORE"
    });
    var writeChain = Promise.resolve();
    var settled = false;
    function fail(err) {
      if (settled) return;
      settled = true;
      try { stream.pause(); } catch (e) {}
      reject(err);
    }
    stream.on("data", function(chunk, meta) {
      stream.pause();
      writeChain = writeChain.then(function() {
        return writable.write(chunk);
      }).then(function() {
        var local = meta && typeof meta.percent === "number" ? meta.percent : 0;
        var overall = totalFiles ? ((alreadyPacked + fileCount * local / 100) / totalFiles) : 1;
        setTaskProgress(85 + overall * 15, "正在流式写入第 " + batchNo + " 包 ZIP…");
        stream.resume();
      });
      writeChain.catch(fail);
    });
    stream.on("error", fail);
    stream.on("end", function() {
      writeChain.then(function() {
        return writable.close();
      }).then(function() {
        if (settled) return;
        settled = true;
        resolve();
      }).catch(fail);
    });
    stream.resume();
  });
}


function delayMs(ms) {
  return new Promise(function(resolve) { setTimeout(resolve, ms); });
}

// 关闭文件后再读取文件尾，检查 ZIP End Of Central Directory 标记。
// 单包控制在约 500MB，正常情况下不需要 ZIP64。
async function verifyWrittenZip(fileHandle) {
  var savedFile = await fileHandle.getFile();
  if (!savedFile || savedFile.size < 22) {
    throw new Error("ZIP 文件写入后大小异常，文件可能不完整");
  }
  var tailStart = Math.max(0, savedFile.size - 65557);
  var tail = new Uint8Array(await savedFile.slice(tailStart).arrayBuffer());
  var found = false;
  for (var i = tail.length - 22; i >= 0; i--) {
    if (tail[i] === 0x50 && tail[i + 1] === 0x4b &&
        tail[i + 2] === 0x05 && tail[i + 3] === 0x06) {
      found = true;
      break;
    }
  }
  if (!found) {
    throw new Error("ZIP 文件尾校验失败，未找到完整的 ZIP 结束标记");
  }
  return savedFile.size;
}

// 每次尝试都重新获取文件句柄和 Writable，严格串行写入。
// 如果底层文件系统短暂锁定，最多重试 3 次。
async function writeZipBatchWithRetry(zip, directoryHandle, zipName, batchNo, fileCount, totalFiles, alreadyPacked) {
  var lastError = null;
  for (var attempt = 1; attempt <= 3; attempt++) {
    var writable = null;
    try {
      document.getElementById("statusText").textContent =
        "正在保存第 " + batchNo + " 包 ZIP（第 " + attempt + " 次尝试）…";
      var fileHandle = await directoryHandle.getFileHandle(zipName, { create: true });
      writable = await fileHandle.createWritable({ keepExistingData: false });
      await streamZipToWritable(zip, writable, batchNo, fileCount, totalFiles, alreadyPacked);
      writable = null; // streamZipToWritable 已成功 close
      var savedSize = await verifyWrittenZip(fileHandle);
      return savedSize;
    } catch (err) {
      lastError = err;
      if (writable) {
        try { await writable.abort(); } catch (abortErr) {}
      }
      console.warn("ZIP 第 " + batchNo + " 包第 " + attempt + " 次写入失败：", err);
      if (attempt < 3) {
        document.getElementById("statusText").textContent =
          "第 " + batchNo + " 包写入遇到文件系统异常，正在重新尝试…";
        await delayMs(500 * attempt);
      }
    }
  }
  throw lastError || new Error("ZIP 写入失败");
}

function makeZipManifest(entries, batchNo) {
  var lines = [
    "视频批量组合合成引擎 - ZIP 分包清单",
    "分包编号：" + batchNo,
    "生成时间：" + new Date().toLocaleString(),
    "本包视频数量：" + entries.length,
    "",
    "文件名\t大小（字节）"
  ];
  entries.forEach(function(item) {
    lines.push(item.name + "\t" + item.size);
  });
  return lines.join("\n");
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
  currentBatchBlob = null;
  currentBatchFilename = null;
  pendingBatchResolve = null;
  pendingBatchDownloadStarted = false;
  currentBatchUrl = null;
  batchSequence = 1;
  banner.className = "status-banner status-running";

  var directoryHandle = null;
  var useDirectoryStream = typeof window.showDirectoryPicker === "function";
  if (useDirectoryStream) {
    try {
      statusText.textContent = "请选择 ZIP 压缩包保存文件夹…";
      directoryHandle = await window.showDirectoryPicker({ mode: "readwrite" });
    } catch (pickErr) {
      statusText.textContent = "已取消任务：未选择保存文件夹";
      banner.className = "status-banner";
      btn.disabled = false;
      return;
    }
  }

  try {
    var createFFmpeg = FFmpeg.createFFmpeg;
    var fetchFile = FFmpeg.fetchFile;
    var localCoreUrl = new URL("./ffmpeg-core.js", window.location.href).href;
    var trackItems = [];
    var trackFiles = [];
    var combos;
    var ext = document.getElementById("outputFormat").value;
    var zip = new JSZip();
    var batchEntries = [];
    var batchBytes = 0;
    var batchCount = 0;
    var packedFiles = 0;
    var zipCount = 0;
    var directorySavedBatches = 0;
    var fallbackDownloadBatches = 0;
    var taskStamp = Date.now();

    statusText.textContent = "正在整理素材清单…";
    for (var tIdx = 0; tIdx < tracks.length; tIdx++) {
      var items = [];
      for (var fIdx = 0; fIdx < tracks[tIdx].files.length; fIdx++) {
        var code = ("000" + (fIdx + 1)).slice(-3);
        var vName = "t" + tIdx + "_" + code + ".mp4";
        // 只保存 File 引用，不提前把全部源视频读入内存。
        items.push({ vName: vName, code: code, file: tracks[tIdx].files[fIdx] });
      }
      trackItems.push(items);
    }
    combos = cartesian(trackItems);

    async function flushZipBatch() {
      if (!batchEntries.length) return;
      zipCount += 1;
      var zipName = "批量合成视频_" + taskStamp + "_" + String(zipCount).padStart(3, "0") + ".zip";
      zip.file("打包清单.txt", makeZipManifest(batchEntries, zipCount), { compression: "STORE" });
      statusText.textContent = "正在生成第 " + zipCount + " 包 ZIP…";

      if (directoryHandle) {
        try {
          await writeZipBatchWithRetry(
            zip, directoryHandle, zipName, zipCount,
            batchEntries.length, combos.length, packedFiles
          );
          directorySavedBatches += 1;
        } catch (writeErr) {
          console.error("本地文件夹连续写入失败，切换为逐包下载：", writeErr);
          // 尝试清理可能留下的不完整文件；清理失败不阻断备用下载。
          try { await directoryHandle.removeEntry(zipName); } catch (removeErr) {}
          directoryHandle = null;
          statusText.textContent =
            "本地文件夹写入连续失败，正在切换浏览器下载方式保存第 " + zipCount + " 包…";
          document.getElementById("currentDetail").textContent =
            "前三包等已成功保存的文件会保留；本包及后续 ZIP 将通过浏览器逐包下载。";
          var fallbackBlob = await zip.generateAsync({
            type: "blob",
            streamFiles: true,
            compression: "STORE",
            onUpdate: function(meta) {
              var local = meta && typeof meta.percent === "number" ? meta.percent : 0;
              var overall = combos.length ? ((packedFiles + batchEntries.length * local / 100) / combos.length) : 1;
              setTaskProgress(85 + overall * 15, "正在备用生成第 " + zipCount + " 包 ZIP…");
            }
          });
          await waitForFallbackDownload(fallbackBlob, zipName, zipCount, batchEntries.length);
          fallbackDownloadBatches += 1;
        }
      } else {
        // 备用模式：每包约 500MB，逐包点击下载后才继续。
        var blob = await zip.generateAsync({
          type: "blob",
          streamFiles: true,
          compression: "STORE",
          onUpdate: function(meta) {
            var local = meta && typeof meta.percent === "number" ? meta.percent : 0;
            var overall = combos.length ? ((packedFiles + batchEntries.length * local / 100) / combos.length) : 1;
            setTaskProgress(85 + overall * 15, "正在生成第 " + zipCount + " 包 ZIP…");
          }
        });
        await waitForFallbackDownload(blob, zipName, zipCount, batchEntries.length);
        fallbackDownloadBatches += 1;
      }

      packedFiles += batchEntries.length;
      document.getElementById("progressFill").style.width = (85 + packedFiles / combos.length * 15) + "%";
      document.getElementById("progressPercent").textContent = Math.round(85 + packedFiles / combos.length * 15) + "%";
      document.getElementById("currentDetail").textContent = "已完成打包：" + packedFiles + " / " + combos.length + " 个视频；已生成 " + zipCount + " 包";

      // 释放本批 ZIP 对象及其视频字节引用，再开始下一批。
      zip = null;
      batchEntries = [];
      batchBytes = 0;
      batchCount = 0;
      zip = new JSZip();
    }

    for (var i = 0; i < combos.length; i++) {
      var combo = combos[i];
      var outName = combo.map(function(item) { return item.code; }).join("_") + "." + ext;
      var pct = Math.round(((i + 1) / combos.length) * 85);
      statusText.textContent = "正在本地合并中（" + (i + 1) + " / " + combos.length + "）…";
      document.getElementById("currentDetail").textContent = "当前输出：" + outName;
      setTaskProgress(pct, "当前输出：" + outName);

      var ff = createFFmpeg({
        log: false,
        mainName: "main",
        corePath: localCoreUrl
      });
      var outputData = null;
      try {
        await ff.load();
        var listLines = [];
        for (var c = 0; c < combo.length; c++) {
          var inputBytes = await fetchFile(combo[c].file);
          ff.FS("writeFile", combo[c].vName, inputBytes);
          inputBytes = null;
          listLines.push("file '" + combo[c].vName + "'");
        }
        ff.FS("writeFile", "list.txt", listLines.join("\n"));
        try {
          await ff.run("-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", outName);
        } catch (runErr) {
          if (String(runErr).indexOf("exit(0)") === -1) throw runErr;
        }
        outputData = ff.FS("readFile", outName);
      } finally {
        try { ff.exit(); } catch (exitErr) {}
      }

      if (!outputData || !outputData.byteLength) {
        throw new Error("合成结果为空：" + outName);
      }
      var outputSize = outputData.byteLength;
      // 若加入当前视频会超过目标包大小，先保存上一包，避免把多个大文件堆在同一个 ZIP 中。
      if (batchEntries.length && batchBytes + outputSize > ZIP_TARGET_BYTES) {
        await flushZipBatch();
      }
      if (outputSize > ZIP_WARN_BYTES) {
        statusText.textContent = "提示：单个视频超过 1GB，将单独打包：" + outName;
      }
      zip.file(outName, outputData, { binary: true, compression: "STORE" });
      batchEntries.push({ name: outName, size: outputSize });
      batchBytes += outputSize;
      batchCount += 1;
      outputData = null;

      if (batchBytes >= ZIP_TARGET_BYTES) {
        await flushZipBatch();
      }
    }

    await flushZipBatch();
    setTaskProgress(100, "全部视频已完成打包");

    if (cfg && cfg.type === "count") {
      rec.usedCount += 1;
      saveRecord(currentUser, rec);
      updateBadge();
    }

    banner.className = "status-banner status-done";
    statusText.textContent = "全部 " + combos.length + " 个视频合成并打包完成！共生成 " + zipCount + " 个 ZIP。";
    document.getElementById("currentDetail").textContent =
      "共 " + zipCount + " 包；保存到所选文件夹：" + directorySavedBatches +
      " 包；通过浏览器下载：" + fallbackDownloadBatches + " 包" +
      (fallbackDownloadBatches ? "。请检查浏览器下载目录，并将备用下载的 ZIP 移入目标文件夹。" : "。");
    dlBtn.style.display = "none";
  } catch (err) {
    console.error(err);
    banner.className = "status-banner";
    statusText.textContent = "任务异常：" + (err && err.message ? err.message : err);
    document.getElementById("currentDetail").textContent = "已完成的 ZIP 分包会保留；请根据错误提示处理后重试。";
  } finally {
    btn.disabled = false;
  }
};
