/* 运营中心 · B 栏目口径强化补丁（2026-12-30）
   目标：
   1) B 栏目“产出”全部明确为「锡化产出」；
   2) B 锡化产出与 A 表销售单价按封装外型精准匹配（不模糊匹配），再计算销售收入；
   3) B 表上传解析仅取锡化产出（支持 锡化产出 / 锡化产出数量 / 锡化产出(条) 表头，
      以及同表含 软胶产出/锡化产出 双列或 工序/镀别 行标识的场景；兼容旧表头“产出数量”）；
   4) 不改动数据计算逻辑、不改动其他模块。
   仅覆盖呈现文案与 B 表解析，运行时挂接在 app.js 之后（由 aurora-notes-fold.js 加载）。 */
(function () {
  'use strict';
  if (window.__HZ_BTIN_PATCH__) return;
  window.__HZ_BTIN_PATCH__ = true;

  function patchAll() {
    if (typeof window.computeSummary !== 'function' || typeof window.priceMap !== 'function') return false;

    if (window.MODULES && MODULES.B) {
      MODULES.B.name = '锡化产出';
      MODULES.B.name2 = '每日锡化产出';
      MODULES.B.desc = '上传每日锡化产出（条），按封装外型与 A 表销售单价精准匹配后计算销售收入';
    }
    if (Array.isArray(window.BOARD_COLS)) {
      BOARD_COLS.forEach(function (d) {
        if (d.k === 'revenue') d.desc = 'B 锡化日产出 × A 销售单价（按封装外型精准匹配）';
        if (d.k === 'qty') { d.l = '锡化产出数量'; d.desc = 'B 锡化日产出数量汇总'; }
      });
    }

    if (!window.matchPrice) {
      window.matchPrice = function (pm, model) {
        var k = String(model == null ? '' : model).trim();
        if (!k || !pm) return null;
        if (!Object.prototype.hasOwnProperty.call(pm, k)) return null;
        var v = Number(pm[k]);
        return isFinite(v) ? v : null;
      };
    }

    // 1) B 表上传解析：仅取锡化产出
    if (typeof window.parseSheet === 'function' && !window.parseSheet.__hzTinPatched) {
      var origParse = window.parseSheet;
      var newParse = function (key, aoa) {
        if (key !== 'B') return origParse(key, aoa);
        var out = [];
        function normDate(v) {
          if (v == null) return null;
          var d = normDayValue(v);
          return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
        }
        function num(v) { return numValue(v); }
        // 定位长表表头：日期 + 封装外型/封装形式/型号
        var hi = -1;
        for (var ih = 0; ih < Math.min(aoa.length, 8); ih++) {
          var line = (aoa[ih] || []).map(function (v) { return String(v == null ? '' : v); }).join('|');
          if (line.indexOf('日期') >= 0 && (line.indexOf('封装外型') >= 0 || line.indexOf('封装形式') >= 0 || line.indexOf('型号') >= 0)) { hi = ih; break; }
        }
        var start = hi >= 0 ? hi + 1 : 0;
        var cDate = 0, cModel = 1, cQty = 2, cProc = -1, cTin = -1, cGeneric = -1;
        if (hi >= 0) {
          var hdr = aoa[hi] || [], gotDate = false, gotModel = false;
          hdr.forEach(function (h, j) {
            var s = String(h == null ? '' : h).replace(/\s+/g, '');
            if (!s) return;
            if (!gotDate && /日期|时间|生产日/.test(s)) { cDate = j; gotDate = true; }
            if (!gotModel && /封装外型|封装形式|封装|型号/.test(s)) { cModel = j; gotModel = true; }
            if (/工序|镀别|工艺/.test(s) && !/产出|数量|条/.test(s)) { cProc = j; }
            if (/锡化/.test(s) && /(产出|数量|条|完工|产量)/.test(s)) { if (cTin < 0) cTin = j; }
            if (/^(产出数量|数量|条数|产出|产量|完工数)$/.test(s)) { if (cGeneric < 0) cGeneric = j; }
          });
          if (cTin >= 0) cQty = cTin;
          else if (cGeneric >= 0) cQty = cGeneric;
        }
        for (var i = start; i < aoa.length; i++) {
          var r = aoa[i] || [];
          var dt = normDate(r[cDate]);
          if (!dt || dt.length < 8) continue;
          if (cProc >= 0) {
            var ptxt = String(r[cProc] == null ? '' : r[cProc]).trim();
            if (ptxt && ptxt.indexOf('锡化') < 0) continue; // 只保留锡化，跳过软胶等其他工序
          }
          var model = r[cModel], qty = num(r[cQty]);
          if (model != null && String(model).trim() && isFinite(qty)) out.push([dt, String(model).trim(), qty]);
        }
        // 宽表兜底（保持原 app.js 的宽表兼容逻辑）
        if (!out.length) {
          var dateRowIdx = -1, dateCols = [];
          for (var dr = 0; dr < Math.min(aoa.length, 4); dr++) {
            var cols = [];
            (aoa[dr] || []).forEach(function (v, j) {
              if (typeof v === 'number' && v > 40000 && v < 60000) {
                var d = normDate(v);
                if (d && d.length === 10) cols.push({ j: j, d: d });
              }
            });
            if (cols.length >= 1) { dateRowIdx = dr; dateCols = cols; break; }
          }
          if (dateRowIdx >= 0) {
            var dataStart = dateRowIdx + 1;
            for (var hr = dataStart; hr < Math.min(aoa.length, dateRowIdx + 4); hr++) {
              var l = (aoa[hr] || []).join('|');
              if (l.indexOf('封装外型') >= 0 || l.indexOf('封装形式') >= 0) { dataStart = hr + 1; break; }
            }
            dateCols.forEach(function (dc) {
              for (var rr = dataStart; rr < aoa.length; rr++) {
                var row = aoa[rr] || [];
                var mo = row[dc.j], q = num(row[dc.j + 1]);
                if (mo != null && String(mo).trim() && isFinite(q)) out.push([dc.d, String(mo).trim(), q]);
              }
            });
          }
        }
        return out;
      };
      newParse.__hzTinPatched = true;
      window.parseSheet = newParse;
    }

    // 2) 可见文案统一为“锡化产出”
    if (typeof window.metricsStripInner === 'function' && !window.metricsStripInner.__hzTinPatched) {
      var om = window.metricsStripInner;
      window.metricsStripInner = function () {
        var h = om.apply(this, arguments);
        return String(h).replace(/当月产出总量（B）/g, '当月锡化产出总量（B）').replace(/条日产出记录/g, '条锡化日产出记录');
      };
      window.metricsStripInner.__hzTinPatched = true;
    }
    if (typeof window.heroInner === 'function' && !window.heroInner.__hzTinPatched) {
      var oh = window.heroInner;
      window.heroInner = function () {
        var h = oh.apply(this, arguments);
        return String(h).replace(/产出数量（条）/g, '锡化产出数量（条）');
      };
      window.heroInner.__hzTinPatched = true;
    }
    if (typeof window.heroPanelInner === 'function' && !window.heroPanelInner.__hzTinPatched) {
      var ohp = window.heroPanelInner;
      window.heroPanelInner = function () {
        var h = ohp.apply(this, arguments);
        return String(h).replace(/B 日产出 × A 单价/g, 'B 锡化日产出 × A 单价');
      };
      window.heroPanelInner.__hzTinPatched = true;
    }
    if (typeof window.top5Inner === 'function' && !window.top5Inner.__hzTinPatched) {
      var ot = window.top5Inner;
      window.top5Inner = function () {
        var h = ot.apply(this, arguments);
        return String(h)
          .replace(/B 日产出 × A 销售单价汇总/g, 'B 锡化日产出 × A 销售单价（精准匹配）汇总')
          .replace(/B 日产出与 A 销售单价匹配/g, 'B 锡化日产出与 A 销售单价按封装外型精准匹配');
      };
      window.top5Inner.__hzTinPatched = true;
    }
    if (typeof window.moduleMeta === 'function' && !window.moduleMeta.__hzTinPatched) {
      var omm = window.moduleMeta;
      window.moduleMeta = function (key) {
        var o = omm.apply(this, arguments);
        if (key === 'B' && o) {
          o.format = '日期, 封装外型, 锡化产出数量（条）　（日期格式 YYYY-MM-DD；仅统计锡化工序产出，按封装外型与 A 表销售单价精准匹配）';
          if (Array.isArray(o.headers) && o.headers[2]) o.headers[2] = { t: '锡化产出数量', num: true };
        }
        return o;
      };
      window.moduleMeta.__hzTinPatched = true;
    }
    if (typeof window.moduleStats === 'function' && !window.moduleStats.__hzTinPatched) {
      var oms = window.moduleStats;
      window.moduleStats = function (key) {
        var h = oms.apply(this, arguments);
        if (key === 'B') h = String(h).replace(/总产出数量/g, '总锡化产出数量');
        return h;
      };
      window.moduleStats.__hzTinPatched = true;
    }
    if (typeof window.downloadTemplate === 'function' && !window.downloadTemplate.__hzTinPatched) {
      var odt = window.downloadTemplate;
      window.downloadTemplate = function (key) {
        if (key !== 'B') return odt.apply(this, arguments);
        var csv = '日期,封装外型,锡化产出数量\n2026-09-01,SOP8,800\n2026-09-01,TO220AB-3,28795';
        var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = '模板_' + MODULES.B.name + '.csv';
        a.click();
        if (typeof window.toast === 'function') toast('模板已下载', 'info');
      };
      window.downloadTemplate.__hzTinPatched = true;
    }

    // 3) 兜底：DOM 文本节点统一替换，防止静态模板中残留旧文案
    var body = document.body;
    if (body && !window.__HZ_BTIN_DOM_PATCHED__) {
      window.__HZ_BTIN_DOM_PATCHED__ = true;
      var REPLACES = [
        [/当月产出总量（B）/g, '当月锡化产出总量（B）'],
        [/条日产出记录/g, '条锡化日产出记录'],
        [/B 日产出 × A 销售单价/g, 'B 锡化日产出 × A 销售单价（按封装外型精准匹配）'],
        [/B 日产出 × A 单价/g, 'B 锡化日产出 × A 单价'],
        [/E 月物料用量 \+ 月产出/g, 'E 月物料用量 + 月锡化产出']
      ];
      var pending = false;
      var patchText = function () {
        pending = false;
        var root = document.getElementById('content') || body;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
        var n;
        while ((n = walker.nextNode())) {
          var t = n.nodeValue;
          if (!t || !/(产出总量|日产出记录|B 日产出|月产出)/.test(t)) continue;
          var v = t;
          for (var i = 0; i < REPLACES.length; i++) v = v.replace(REPLACES[i][0], REPLACES[i][1]);
          if (v !== t) n.nodeValue = v;
        }
      };
      var schedule = function () {
        if (pending) return;
        pending = true;
        if (window.requestAnimationFrame) requestAnimationFrame(patchText); else setTimeout(patchText, 50);
      };
      try {
        var obs = new MutationObserver(schedule);
        obs.observe(document.body, { childList: true, subtree: true, characterData: true });
      } catch (e) {}
      patchText();
    }

    if (!window.__HZ_BTIN_RERENDERED__ && window.state && window.state.user && typeof window.render === 'function') {
      window.__HZ_BTIN_RERENDERED__ = true;
      try { render(); } catch (e) {}
    }
    return true;
  }

  if (!patchAll()) {
    var tries = 0;
    var timer = setInterval(function () {
      if (patchAll() || ++tries > 100) clearInterval(timer);
    }, 50);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { patchAll(); } catch (e) {} });
  window.addEventListener('load', function () { try { patchAll(); } catch (e) {} });
})();
