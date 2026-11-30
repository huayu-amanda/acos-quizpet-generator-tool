"use strict";

var fs = require('fs');
var path = require('path');

var normalizeConfValue = function(value) {
  if (typeof value !== 'string') {
    return value === undefined || value === null ? '' : String(value);
  }
  var v = value.trim().replace(/\r$/, '');
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1);
  }
  return v;
};

var parseQuizpetConf = function(raw) {
  var text = String(raw || '').trim();
  if (!text) {
    return {};
  }

  if (text[0] === '{') {
    try {
      var parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        var jsonOut = {};
        Object.keys(parsed).forEach(function(key) {
          if (parsed[key] !== undefined && parsed[key] !== null) {
            jsonOut[key] = String(parsed[key]);
          }
        });
        return jsonOut;
      }
    } catch (_e) {
      // Fall through to key=value parser if not valid JSON.
    }
  }

  var conf = {};
  text.split(/\r?\n/).forEach(function(line) {
    var trimmed = line.trim();
    if (!trimmed || trimmed[0] === '#' || trimmed[0] === ';') {
      return;
    }
    var eq = trimmed.indexOf('=');
    if (eq <= 0) {
      return;
    }
    var key = trimmed.slice(0, eq).trim();
    var val = normalizeConfValue(trimmed.slice(eq + 1));
    if (key) {
      conf[key] = val;
    }
  });

  return conf;
};

var resolveQuizpetConfPath = function(explicitPath) {
  var candidates = [];

  if (explicitPath && String(explicitPath).trim()) {
    candidates.push(String(explicitPath).trim());
  }
  if (process.env.QUIZPET_CONF_PATH && String(process.env.QUIZPET_CONF_PATH).trim()) {
    candidates.push(String(process.env.QUIZPET_CONF_PATH).trim());
  }
  if (require.main && require.main.filename) {
    candidates.push(path.join(path.dirname(require.main.filename), 'quizpet.conf'));
  }
  candidates.push(path.join(process.cwd(), 'quizpet.conf'));
  // Fallback when installed under <acos-server>/node_modules/acos-quizpet-generator-tool
  candidates.push(path.resolve(__dirname, '..', '..', '..', 'quizpet.conf'));

  for (var i = 0; i < candidates.length; i++) {
    var candidate = candidates[i];
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
};

var loadQuizpetConf = function(explicitPath) {
  var confPath = resolveQuizpetConfPath(explicitPath);
  if (!confPath) {
    return {};
  }

  try {
    var raw = fs.readFileSync(confPath, 'utf8');
    return parseQuizpetConf(raw);
  } catch (_e) {
    return {};
  }
};

var getConfigValue = function(conf, key, fallback) {
  var envVal = process.env[key];
  if (envVal !== undefined && envVal !== null && String(envVal).trim() !== '') {
    return String(envVal).trim();
  }

  if (conf && conf[key] !== undefined && conf[key] !== null && String(conf[key]).trim() !== '') {
    return String(conf[key]).trim();
  }

  return fallback !== undefined ? fallback : '';
};

module.exports = {
  parseQuizpetConf: parseQuizpetConf,
  resolveQuizpetConfPath: resolveQuizpetConfPath,
  loadQuizpetConf: loadQuizpetConf,
  getConfigValue: getConfigValue
};
