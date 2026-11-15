# 1. Update app/src/live.css
with open('app/src/live.css', 'r', encoding='utf-8') as f:
    live_css = f.read()

old_topbar_live = '''/* Apple-style Topbar */
.pilot-topbar {
  background: var(--brand-gradient) !important;
  color: #ffffff !important;
  height: 70px !important;
  padding: 0 clamp(16px, 4vw, 36px) !important;
  border-bottom: none !important;
  box-shadow: 0 4px 20px rgba(7, 42, 114, 0.18) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  position: sticky !important;
  top: 0 !important;
  z-index: 50 !important;
}'''

new_topbar_live = '''/* Clean Topbar Header - No blue background, auto-hide scroll parallax */
.pilot-topbar {
  background: rgba(255, 255, 255, 0.92) !important;
  backdrop-filter: blur(14px) !important;
  -webkit-backdrop-filter: blur(14px) !important;
  color: #0f172a !important;
  height: 62px !important;
  min-height: 62px !important;
  padding: 0 clamp(16px, 3.5vw, 28px) !important;
  border-bottom: 1px solid rgba(226, 232, 240, 0.85) !important;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  position: sticky !important;
  top: 0 !important;
  z-index: 80 !important;
  transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease !important;
  will-change: transform, opacity;
}

.pilot-topbar.topbar-hidden {
  transform: translateY(-100%) !important;
  opacity: 0 !important;
  pointer-events: none !important;
}

/* Header Avatar Circle */
.topbar-avatar-btn {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 40px !important;
  height: 40px !important;
  border-radius: 50% !important;
  border: 1.5px solid #cbd5e1 !important;
  background: #f1f5f9 !important;
  padding: 0 !important;
  overflow: hidden !important;
  cursor: pointer !important;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08) !important;
  transition: transform 0.15s ease, box-shadow 0.15s ease !important;
  flex-shrink: 0 !important;
}

.topbar-avatar-btn:hover {
  transform: scale(1.05);
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.15) !important;
  border-color: #94a3b8 !important;
}

.topbar-avatar-img {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  border-radius: 50% !important;
  display: block !important;
}

.topbar-avatar-placeholder {
  width: 100% !important;
  height: 100% !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  background: linear-gradient(135deg, #0284c7, #0369a1) !important;
  color: #ffffff !important;
  font-weight: 700 !important;
  font-size: 0.95rem !important;
}

/* Header Action Buttons on Right: Bell & Role Switch */
.topbar-icon-btn {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 40px !important;
  height: 40px !important;
  border-radius: 50% !important;
  border: 1px solid #e2e8f0 !important;
  background: #ffffff !important;
  color: #334155 !important;
  cursor: pointer !important;
  position: relative !important;
  transition: all 0.18s ease !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05) !important;
  padding: 0 !important;
  flex-shrink: 0 !important;
}

.topbar-icon-btn:hover {
  background: #f8fafc !important;
  color: #0f172a !important;
  border-color: #cbd5e1 !important;
  transform: translateY(-1px);
}

.topbar-role-switch-btn {
  background: #f8fafc !important;
  color: #0284c7 !important;
}

.topbar-role-switch-btn:hover {
  background: #e0f2fe !important;
  color: #0369a1 !important;
  border-color: #bae6fd !important;
}

.topbar-badge {
  position: absolute !important;
  top: -2px !important;
  right: -2px !important;
  min-width: 18px !important;
  height: 18px !important;
  padding: 0 4px !important;
  background: #ef4444 !important;
  color: #ffffff !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  line-height: 18px !important;
  text-align: center !important;
  border-radius: 999px !important;
  border: 2px solid #ffffff !important;
  box-sizing: content-box !important;
}

.top-auth-btn {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  padding: 7px 14px !important;
  border-radius: 999px !important;
  background: #0284c7 !important;
  color: #ffffff !important;
  font-size: 0.82rem !important;
  font-weight: 700 !important;
  text-decoration: none !important;
  transition: all 0.15s ease !important;
}

.top-auth-btn:hover {
  background: #0369a1 !important;
}'''

assert old_topbar_live in live_css, 'old_topbar_live not found'
live_css = live_css.replace(old_topbar_live, new_topbar_live, 1)

# In live_css, also fix kader-pwa-shell topbar
old_kader_topbar = '''.kader-pwa-shell .pilot-topbar {
  position: sticky !important;
  top: 0 !important;
  z-index: 40 !important;
  height: 60px !important;
  padding: 0 clamp(16px, 3.5vw, 24px) !important;
  background: #0052cc !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
}'''

new_kader_topbar = '''.kader-pwa-shell .pilot-topbar {
  position: sticky !important;
  top: 0 !important;
  z-index: 80 !important;
  height: 62px !important;
  padding: 0 clamp(16px, 3.5vw, 24px) !important;
  background: rgba(255, 255, 255, 0.92) !important;
  backdrop-filter: blur(14px) !important;
  -webkit-backdrop-filter: blur(14px) !important;
  border-bottom: 1px solid rgba(226, 232, 240, 0.85) !important;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
}'''

assert old_kader_topbar in live_css, 'old_kader_topbar not found'
live_css = live_css.replace(old_kader_topbar, new_kader_topbar, 1)

with open('app/src/live.css', 'w', encoding='utf-8', newline='') as f:
    f.write(live_css)
print('live.css updated successfully')

# 2. Update app/src/citizen-responsive.css
with open('app/src/citizen-responsive.css', 'r', encoding='utf-8') as f:
    cit_css = f.read()

old_cit_topbar = '.citizen-shell .pilot-topbar,.citizen-shell:has(.citizen-home) .pilot-topbar {display:flex!important;height:60px;min-height:60px;padding:0 20px;background:#0752c9;position:sticky;top:0;z-index:75}'
new_cit_topbar = '.citizen-shell .pilot-topbar,.citizen-shell:has(.citizen-home) .pilot-topbar {display:flex!important;height:62px;min-height:62px;padding:0 clamp(16px, 3.5vw, 24px);background:rgba(255,255,255,0.92)!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(226,232,240,0.85);box-shadow:0 1px 3px rgba(15,23,42,0.04);position:sticky;top:0;z-index:80}'

assert old_cit_topbar in cit_css, 'old_cit_topbar not found'
cit_css = cit_css.replace(old_cit_topbar, new_cit_topbar, 1)

with open('app/src/citizen-responsive.css', 'w', encoding='utf-8', newline='') as f:
    f.write(cit_css)
print('citizen-responsive.css updated successfully')

# 3. Update app/src/pilot-poster.css
with open('app/src/pilot-poster.css', 'r', encoding='utf-8') as f:
    poster_css = f.read()

old_poster_topbar = '@media(max-width:760px){.pilot-topbar{background:linear-gradient(100deg,#082a83,#0956d3);border-bottom:0}'
new_poster_topbar = '@media(max-width:760px){.pilot-topbar{background:rgba(255,255,255,0.94);border-bottom:1px solid #e2e8f0;color:#0f172a}'

assert old_poster_topbar in poster_css, 'old_poster_topbar not found'
poster_css = poster_css.replace(old_poster_topbar, new_poster_topbar, 1)

with open('app/src/pilot-poster.css', 'w', encoding='utf-8', newline='') as f:
    f.write(poster_css)
print('pilot-poster.css updated successfully')
