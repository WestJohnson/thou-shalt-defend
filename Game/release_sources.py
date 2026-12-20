"""Shared source contract for the offline game, archive and read-only evidence tools."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PORTABLE = (ROOT / 'Atelier/editions.json').is_file()
ATELIER = (ROOT if PORTABLE else ROOT.parent) / 'Atelier'

# Include exactly the same runtime files in the standalone page and offline ZIP.
STYLES = ('stage.css', 'Folio/hud/mobile.css', 'menu.css', 'folio.css',
          'responsive.css', 'insight.css', 'choices.css', 'finishing.css', 'Audio/levels.css', 'announcements.css', 'victory.css', 'keys.css')
SCRIPTS = ('battle.cjs', 'lanes.js', 'Folio/order/actors.js', 'Folio/grove/actors.js',
           'Audio/effects.js', 'Audio/score.js', 'Audio/mix.js',
           'theatre.js', 'flights.js', 'screen.js', 'folio.js', 'insight.js', 'ledger.js', 'Audio/levels.js', 'announcements.js', 'victory.js', 'keys.js', 'render.js')
SOUNDS = {i:f'Audio/Cues/{i:02}.wav' for i in (*range(40),45,46)}
