/* TOPRENT: офлайн-режим приложения. Версия кэша = VER из build.py */
"use strict";
var VER = "__VER__";
var CACHE = "tpr-" + VER;
var APP = "/prilozhenie/";
var CORE = [
  APP,
  "/",
  "/avto/",
  "/kontakty/",
  "/assets/app.js?v=" + VER,
  "/assets/fonts/onest-cyrillic-wght-normal.woff2",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/site.webmanifest"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("tpr-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.indexOf("/api/") === 0) return;

  // страницы: сначала сеть (свежие тексты), без сети — из кэша, иначе экран приложения
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(url.pathname, copy); }); }
      return res;
    }).catch(function () {
      return caches.match(url.pathname).then(function (r) { return r || caches.match(APP); });
    }));
    return;
  }

  // стили, скрипты, шрифты, картинки: сначала кэш
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok && /\.(css|js|woff2|png|jpg|webp|ico|svg)$/.test(url.pathname)) {
        var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    });
  }));
});
