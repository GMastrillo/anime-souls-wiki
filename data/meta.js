// Public Runes, Formations & Pets reference
window.WIKI_META = {
  "gameName": "Anime Souls",
  "wikiVersion": "2026.12.17",
  "elements": [
    {
      "id": "Ember",
      "resists": "Blossom",
      "bondStat": "ATK",
      "bondTiers": [
        "+5%",
        "+10%",
        "+15%"
      ]
    },
    {
      "id": "Blossom",
      "resists": "Light",
      "bondStat": "HP",
      "bondTiers": [
        "+6%",
        "+12%",
        "+18%"
      ]
    },
    {
      "id": "Light",
      "resists": "Shadow",
      "bondStat": "Crit Rate",
      "bondTiers": [
        "+4 pts",
        "+8 pts",
        "+12 pts"
      ]
    },
    {
      "id": "Shadow",
      "resists": "Frost",
      "bondStat": "Crit Damage",
      "bondTiers": [
        "+10 pts",
        "+20 pts",
        "+30 pts"
      ]
    },
    {
      "id": "Frost",
      "resists": "Tide",
      "bondStat": "DEF",
      "bondTiers": [
        "+8%",
        "+15%",
        "+22%"
      ]
    },
    {
      "id": "Tide",
      "resists": "Ember",
      "bondStat": "Speed",
      "bondTiers": [
        "+4%",
        "+8%",
        "+12%"
      ]
    },
    {
      "id": "Wind",
      "resists": "Earth",
      "bondStat": "Team Synergy",
      "bondTiers": [
        "Up to +11% HP / +10% ATK"
      ]
    },
    {
      "id": "Earth",
      "resists": "Electric",
      "bondStat": "Team Synergy",
      "bondTiers": [
        "Up to +11% HP / +10% ATK"
      ]
    },
    {
      "id": "Electric",
      "resists": "Cosmos",
      "bondStat": "Team Synergy",
      "bondTiers": [
        "Up to +11% HP / +10% ATK"
      ]
    },
    {
      "id": "Cosmos",
      "resists": "Wind",
      "bondStat": "Team Synergy",
      "bondTiers": [
        "Up to +11% HP / +10% ATK"
      ]
    },
    {
      "id": "Magma",
      "resists": "Rare (Ember + Earth)",
      "bondStat": "Team Synergy",
      "bondTiers": [
        "Karneth · Rajeel · Atlas · Brannoc · Edran · Starric"
      ]
    },
    {
      "id": "Eclipse",
      "resists": "Rare (Light + Shadow)",
      "bondStat": "Team Synergy",
      "bondTiers": [
        "Solvane"
      ]
    },
    {
      "id": "Starbloom",
      "resists": "Rare (Blossom + Cosmos)",
      "bondStat": "Team Synergy",
      "bondTiers": [
        "Nova Rae"
      ]
    },
    {
      "id": "Storm",
      "resists": "Rare (Tide + Electric)",
      "bondStat": "Team Synergy",
      "bondTiers": [
        "Thundrax"
      ]
    },
    {
      "id": "God",
      "resists": "Strong vs All (Nobody resists God)",
      "bondStat": "God Element",
      "bondTiers": [
        "Seraphel · Eschael · Zaindros · Kairo & Lumi"
      ]
    }
  ],
  "comboBonds": [
    {
      "id": "twilight",
      "name": "Twilight",
      "needs": "2 Light + 2 Shadow",
      "bonus": "ATK +3%",
      "check": {
        "Light": 2,
        "Shadow": 2
      }
    },
    {
      "id": "steam",
      "name": "Steam",
      "needs": "2 Ember + 2 Tide",
      "bonus": "Speed +3%",
      "check": {
        "Ember": 2,
        "Tide": 2
      }
    },
    {
      "id": "winter_bloom",
      "name": "Winter Bloom",
      "needs": "2 Frost + 2 Blossom",
      "bonus": "DEF +4%",
      "check": {
        "Frost": 2,
        "Blossom": 2
      }
    },
    {
      "id": "prism",
      "name": "Prism",
      "needs": "5 different elements",
      "bonus": "ATK +4%, HP +4%",
      "uniqueElements": 5
    }
  ],
  "runeBuildPresets": [
    {
      "id": "fury",
      "label": {
        "en": "7 Fury (+140% ATK)",
        "pt": "7 Fury (+140% ATK)",
        "es": "7 Fury (+140% ATK)"
      },
      "counts": {
        "fury": 7,
        "ward": 0,
        "vigor": 0,
        "prec": 0,
        "swift": 0
      }
    },
    {
      "id": "fury_5_prec_2",
      "label": {
        "en": "5 Fury + 2 Precision (+100% ATK, +20 Crit)",
        "pt": "5 Fury + 2 Precision (+100% ATK, +20 Crit)",
        "es": "5 Fury + 2 Precision (+100% ATK, +20 Crit)"
      },
      "counts": {
        "fury": 5,
        "ward": 0,
        "vigor": 0,
        "prec": 2,
        "swift": 0
      }
    },
    {
      "id": "mixed_fp",
      "label": {
        "en": "4 Fury + 3 Precision (+80% ATK, +30 Crit)",
        "pt": "4 Fury + 3 Precision (+80% ATK, +30 Crit)",
        "es": "4 Fury + 3 Precision (+80% ATK, +30 Crit)"
      },
      "counts": {
        "fury": 4,
        "ward": 0,
        "vigor": 0,
        "prec": 3,
        "swift": 0
      }
    },
    {
      "id": "fury_3_prec_4",
      "label": {
        "en": "3 Fury + 4 Precision (+60% ATK, +40 Crit)",
        "pt": "3 Fury + 4 Precision (+60% ATK, +40 Crit)",
        "es": "3 Fury + 4 Precision (+60% ATK, +40 Crit)"
      },
      "counts": {
        "fury": 3,
        "ward": 0,
        "vigor": 0,
        "prec": 4,
        "swift": 0
      }
    },
    {
      "id": "precision",
      "label": {
        "en": "7 Precision (+70 Crit Rate)",
        "pt": "7 Precision (+70 Taxa Crítica)",
        "es": "7 Precision (+70 Prob. Crítica)"
      },
      "counts": {
        "fury": 0,
        "ward": 0,
        "vigor": 0,
        "prec": 7,
        "swift": 0
      }
    },
    {
      "id": "ward",
      "label": {
        "en": "7 Ward (+140% DEF)",
        "pt": "7 Ward (+140% DEF)",
        "es": "7 Ward (+140% DEF)"
      },
      "counts": {
        "fury": 0,
        "ward": 7,
        "vigor": 0,
        "prec": 0,
        "swift": 0
      }
    },
    {
      "id": "ward_4_vigor_3",
      "label": {
        "en": "4 Ward + 3 Vigor (+80% DEF, +60% HP)",
        "pt": "4 Ward + 3 Vigor (+80% DEF, +60% HP)",
        "es": "4 Ward + 3 Vigor (+80% DEF, +60% HP)"
      },
      "counts": {
        "fury": 0,
        "ward": 4,
        "vigor": 3,
        "prec": 0,
        "swift": 0
      }
    },
    {
      "id": "vigor",
      "label": {
        "en": "7 Vigor (+140% HP)",
        "pt": "7 Vigor (+140% HP)",
        "es": "7 Vigor (+140% HP)"
      },
      "counts": {
        "fury": 0,
        "ward": 0,
        "vigor": 7,
        "prec": 0,
        "swift": 0
      }
    },
    {
      "id": "swift",
      "label": {
        "en": "7 Swift (+70 Speed)",
        "pt": "7 Swift (+70 Speed)",
        "es": "7 Swift (+70 Speed)"
      },
      "counts": {
        "fury": 0,
        "ward": 0,
        "vigor": 0,
        "prec": 0,
        "swift": 7
      }
    }
  ],
  "runes": [
    {
      "id": "fury",
      "name": "Fury",
      "stat": "Atk +140%",
      "perSlot": "+20% ATK / slot",
      "rarity": "Divine",
      "level": "+10",
      "slots": 7,
      "useFor": {
        "en": "DPS carries and ATK-scaling Healers (boosts both damage and \"% ATK\" heals). Can mix 4 Fury + 3 Precision safely.",
        "pt": "DPS e Healers de ATK (aumenta dano e curas \"% ATK\"). Pode misturar 4 Fury + 3 Precision sem penalidade.",
        "es": "DPS y Sanadores de ATK (aumenta daño y curaciones \"% ATK\"). Se puede mezclar 4 Fury + 3 Precision sin penalización."
      }
    },
    {
      "id": "ward",
      "name": "Ward",
      "stat": "Def +140%",
      "perSlot": "+20% DEF / slot",
      "rarity": "Divine",
      "level": "+10",
      "slots": 7,
      "useFor": {
        "en": "Frontline Tanks and durable melee units using the DEF curve HP / (HP + 20 x DEF).",
        "pt": "Tanks de vanguarda e frontline usando a curva de DEF HP / (HP + 20 x DEF).",
        "es": "Tanques de vanguardia usando la curva de DEF HP / (HP + 20 x DEF)."
      }
    },
    {
      "id": "vigor",
      "name": "Vigor",
      "stat": "Hp +140%",
      "perSlot": "+20% HP / slot",
      "rarity": "Divine",
      "level": "+10",
      "slots": 7,
      "useFor": {
        "en": "Max-HP Shielders (shields stack infinitely in one pool with no timer) and backline Buffers needing survival.",
        "pt": "Shielders por HP máximo (escudos somam num pool único sem timer) e Suportes de retaguarda.",
        "es": "Escuderos por HP máximo (escudos se acumulan sin temporizador) y Soportes de retaguardia."
      }
    },
    {
      "id": "precision",
      "name": "Precision",
      "stat": "Crit +70",
      "perSlot": "+10 pts / slot",
      "rarity": "Divine",
      "level": "+10",
      "slots": 7,
      "useFor": {
        "en": "Mixed with Fury on DPS carries (4 Fury + 3 Precision = +80% ATK, +30 Crit Rate). No set bonus required.",
        "pt": "Misturada com Fury em DPS carries (4 Fury + 3 Precision = +80% ATK, +30 Crit). Sem bônus de set.",
        "es": "Mezclada con Fury en carries DPS (4 Fury + 3 Precision = +80% ATK, +30 Crit). Sin bono de set."
      }
    },
    {
      "id": "swift",
      "name": "Swift",
      "stat": "Spd +70",
      "perSlot": "+10 pts / slot",
      "rarity": "Divine",
      "level": "+10",
      "slots": 7,
      "useFor": {
        "en": "Reduces turn interval (200 / Speed) for faster Basic Attacks (+18 Energy) and earlier Ultimates. Does not shorten skill seconds.",
        "pt": "Reduz tempo entre turnos (200 / Speed) gerando mais Básicos (+18 Energia) e Ultimates. Não reduz CD em segundos.",
        "es": "Reduce intervalo de turno (200 / Speed) dando más Básicos (+18 Energía) y Definitivas. No reduce CD en segundos."
      }
    }
  ],
  "runeRarities": [
    {
      "rarity": "Rare",
      "pctOne": "+3.75%",
      "pctSeven": "+26.25%",
      "flatOne": "+2.5 pts",
      "flatSeven": "+17.5"
    },
    {
      "rarity": "Epic",
      "pctOne": "+6.25%",
      "pctSeven": "+43.75%",
      "flatOne": "+3.75 pts",
      "flatSeven": "+26.25"
    },
    {
      "rarity": "Legendary",
      "pctOne": "+10%",
      "pctSeven": "+70%",
      "flatOne": "+5 pts",
      "flatSeven": "+35"
    },
    {
      "rarity": "Mythic",
      "pctOne": "+15%",
      "pctSeven": "+105%",
      "flatOne": "+7.5 pts",
      "flatSeven": "+52.5"
    },
    {
      "rarity": "Divine",
      "pctOne": "+20%",
      "pctSeven": "+140%",
      "flatOne": "+10 pts",
      "flatSeven": "+70"
    }
  ],
  "roleBaseStats": [
    {
      "role": "Melee",
      "hp": 1000,
      "atk": 110,
      "def": 50,
      "speed": 100,
      "cr": "10%",
      "cd": "150%"
    },
    {
      "role": "Assassin",
      "hp": 700,
      "atk": 135,
      "def": 30,
      "speed": 120,
      "cr": "20%",
      "cd": "175%"
    },
    {
      "role": "Ranged",
      "hp": 800,
      "atk": 125,
      "def": 40,
      "speed": 110,
      "cr": "15%",
      "cd": "160%"
    },
    {
      "role": "Mage",
      "hp": 750,
      "atk": 140,
      "def": 35,
      "speed": 105,
      "cr": "10%",
      "cd": "160%"
    },
    {
      "role": "Tank",
      "hp": 1500,
      "atk": 100,
      "def": 90,
      "speed": 90,
      "cr": "5%",
      "cd": "150%"
    },
    {
      "role": "Healer",
      "hp": 950,
      "atk": 80,
      "def": 55,
      "speed": 106,
      "cr": "5%",
      "cd": "150%"
    },
    {
      "role": "Support",
      "hp": 900,
      "atk": 85,
      "def": 55,
      "speed": 108,
      "cr": "5%",
      "cd": "150%"
    }
  ],
  "combatMath": {
    "verifiedDate": "17 Dec 2026",
    "hitOrderCode": "Damage = ATK x skill % x DEF factor x random 0.95-1.05\n  x element x bonus effects x crit\n  x tank aura x damage reduction x damage-taken debuffs\nThen shields absorb, and the rest hits HP.",
    "defFormulaCode": "Damage taken = max HP / (max HP + 20 x DEF)",
    "speedFormulaCode": "Seconds between turns = 200 / Speed   (1 turn = 2 seconds)",
    "statOrderSteps": [
      "1. Base = role stats x rarity x level x stars x hero tuning",
      "2. Add gear (flat numbers)",
      "3. x (1 + rune % + pet %)",
      "4. x (1 + 5% per Awakening rank)",
      "5. x (1 + Bond %)"
    ],
    "defTable": [
      {
        "hp": "1,000",
        "def": "25",
        "taken": "67%"
      },
      {
        "hp": "1,000",
        "def": "50",
        "taken": "50%"
      },
      {
        "hp": "1,000",
        "def": "100",
        "taken": "33%"
      },
      {
        "hp": "1,000",
        "def": "200",
        "taken": "20%"
      }
    ],
    "energySources": [
      {
        "source": {
          "en": "Basic attack",
          "pt": "Ataque Básico",
          "es": "Ataque Básico"
        },
        "gain": "+18"
      },
      {
        "source": {
          "en": "Active skill",
          "pt": "Skill Ativa",
          "es": "Habilidad Activa"
        },
        "gain": "+7"
      },
      {
        "source": {
          "en": "Being hit",
          "pt": "Ao ser atingido",
          "es": "Al recibir golpe"
        },
        "gain": "+7 per hit"
      },
      {
        "source": {
          "en": "Ultimate cost",
          "pt": "Custo de Ultimate",
          "es": "Costo de Definitiva"
        },
        "gain": "100 (resets to 0)"
      }
    ],
    "elowenTest": [
      {
        "spd": "267",
        "turn": "0.75 s",
        "basics": 87,
        "actives": 12,
        "ults": 14
      },
      {
        "spd": "337 (+70)",
        "turn": "0.59 s",
        "basics": 119,
        "actives": 12,
        "ults": 19
      }
    ],
    "raidMatrix": [
      {
        "effect": {
          "en": "Stun, Freeze",
          "pt": "Stun, Freeze",
          "es": "Aturdir, Congelar"
        },
        "works": {
          "en": "Yes",
          "pt": "Sim",
          "es": "Sí"
        },
        "note": {
          "en": "Boss skips turn. Afterwards immune to Stun/Freeze/Silence for 2 turns (4s) — applies to all units.",
          "pt": "Chefe perde o turno. Depois fica imune a Stun/Freeze/Silence por 2 turnos (4s) — vale para toda unidade.",
          "es": "El jefe pierde el turno. Luego es inmune a Stun/Freeze/Silence 2 turnos (4s) en todos los modos."
        }
      },
      {
        "effect": {
          "en": "\"Frozen enemies take +25% dmg\"",
          "pt": "\"Inimigos congelados +25% dano\"",
          "es": "\"Congelados reciben +25% daño\""
        },
        "works": {
          "en": "Yes",
          "pt": "Sim",
          "es": "Sí"
        },
        "note": {
          "en": "Active while the boss is genuinely Frozen.",
          "pt": "Funciona enquanto o chefe estiver realmente congelado.",
          "es": "Funciona mientras el jefe esté realmente congelado."
        }
      },
      {
        "effect": {
          "en": "Burn, Poison, Curse, Wound",
          "pt": "Queima, Veneno, Maldição, Ferida",
          "es": "Quemadura, Veneno, Maldición, Herida"
        },
        "works": {
          "en": "Yes (1 max)",
          "pt": "Sim (máx. 1)",
          "es": "Sí (máx. 1)"
        },
        "note": {
          "en": "Only 1 DoT effect per target. New DoT replaces old one. Ticks every 2s, cannot crit, gives 0 Energy.",
          "pt": "Apenas 1 DoT por alvo. O novo substitui o antigo. Bate a cada 2s, não crita e não gera Energia.",
          "es": "Solo 1 DoT por objetivo. El nuevo reemplaza al anterior. Actúa cada 2s, no hace crítico ni da Energía."
        }
      },
      {
        "effect": {
          "en": "ATK down",
          "pt": "Redução de ATK",
          "es": "Reducción de ATK"
        },
        "works": {
          "en": "Yes",
          "pt": "Sim",
          "es": "Sí"
        },
        "note": {
          "en": "Reduces boss outgoing damage.",
          "pt": "Faz o chefe bater mais fraco.",
          "es": "Reduce el daño del jefe."
        }
      },
      {
        "effect": {
          "en": "\"Takes more damage\" debuffs",
          "pt": "Debuffs de \"+% dano recebido\"",
          "es": "Debuffs de \"+% daño recibido\""
        },
        "works": {
          "en": "Yes",
          "pt": "Sim",
          "es": "Sí"
        },
        "note": {
          "en": "Multiplies total damage dealt.",
          "pt": "Multiplica seu dano causado.",
          "es": "Multiplica el daño infligido."
        }
      },
      {
        "effect": {
          "en": "DEF down, ignore DEF",
          "pt": "Reduzir / Ignorar DEF",
          "es": "Bajar / Ignorar DEF"
        },
        "works": {
          "en": "No effect",
          "pt": "Sem efeito",
          "es": "Sin efecto"
        },
        "note": {
          "en": "Raid Bosses have 0 DEF. Campaign bosses have real DEF so DEF down works there.",
          "pt": "Raid Bosses têm 0 DEF. Chefes de Campanha têm DEF real, onde funciona.",
          "es": "Los Raid Bosses tienen 0 DEF. Los jefes de Campaña sí tienen DEF real."
        }
      },
      {
        "effect": {
          "en": "Silence",
          "pt": "Silence (Silenciar)",
          "es": "Silencio"
        },
        "works": {
          "en": "No effect",
          "pt": "Sem efeito",
          "es": "Sin efecto"
        },
        "note": {
          "en": "Boss moves are not blocked by Silence.",
          "pt": "Golpes de chefe não são bloqueados por Silence.",
          "es": "Los movimientos del jefe no se bloquean con Silencio."
        }
      },
      {
        "effect": {
          "en": "Inverted, Controlled, Mad",
          "pt": "Invertido, Controlado, Loucura",
          "es": "Invertido, Controlado, Locura"
        },
        "works": {
          "en": "No effect",
          "pt": "Sem efeito",
          "es": "Sin efecto"
        },
        "note": {
          "en": "Boss has no allies to attack, so it hits your squad normally.",
          "pt": "O chefe não tem aliados para atacar, então bate normal no seu time.",
          "es": "El jefe no tiene aliados a los que atacar."
        }
      },
      {
        "effect": {
          "en": "Energy drain",
          "pt": "Dreno de Energia",
          "es": "Drenaje de Energía"
        },
        "works": {
          "en": "No effect",
          "pt": "Sem efeito",
          "es": "Sin efecto"
        },
        "note": {
          "en": "Bosses do not use Energy for big moves.",
          "pt": "Chefes não usam Energia para seus golpes fortes.",
          "es": "Los jefes no usan Energía."
        }
      },
      {
        "effect": {
          "en": "% max / lost HP damage",
          "pt": "Dano por % HP máx/perdido",
          "es": "Daño % HP máx/perdido"
        },
        "works": {
          "en": "Yes (capped)",
          "pt": "Sim (com limite)",
          "es": "Sí (con tope)"
        },
        "note": {
          "en": "Sukuro Cleave capped at +300% ATK. Shunrai Ultimate capped at +400% ATK.",
          "pt": "Cleave de Sukuro limitado a +300% ATK. Ultimate de Shunrai limitada a +400% ATK.",
          "es": "Cleave de Sukuro limitado a +300% ATK. Definitiva de Shunrai a +400% ATK."
        }
      },
      {
        "effect": {
          "en": "Instant kills",
          "pt": "Abate instantâneo",
          "es": "Muerte instantánea"
        },
        "works": {
          "en": "No",
          "pt": "Não",
          "es": "No"
        },
        "note": {
          "en": "Malgrave Grasp Heart only kills non-boss enemies.",
          "pt": "Grasp Heart de Malgrave só executa inimigos comuns.",
          "es": "Grasp Heart de Malgrave solo elimina enemigos no jefes."
        }
      },
      {
        "effect": {
          "en": "Elemental advantage",
          "pt": "Vantagem elemental",
          "es": "Ventaja elemental"
        },
        "works": {
          "en": "Off",
          "pt": "Desligada",
          "es": "Desactivada"
        },
        "note": {
          "en": "Raid Bosses have no element.",
          "pt": "Raid Bosses não possuem elemento.",
          "es": "Los Raid Bosses no tienen elemento."
        }
      }
    ],
    "atkHealBoosters": [
      "Marisel +150%",
      "Yoon Ju-Ah +83%",
      "Floriane +60%",
      "Tsubaki +23%",
      "Irisel +15%"
    ],
    "modesWaves": [
      {
        "mode": {
          "en": "3-Team Arena (3v3)",
          "pt": "Arena 3v3",
          "es": "Arena 3v3"
        },
        "rule": {
          "en": "Full reset every round. Team 1 vs 1, 2 vs 2, 3 vs 3. Best of 3 ends at 2:0. Pets are OFF in Arena; HP is stretched (~20s fights).",
          "pt": "Reset total entre lutas. Time 1x1, 2x2, 3x3. MD3 termina em 2:0. Pets NÃO contam na Arena; HP esticado (~20s).",
          "es": "Reinicio total en cada ronda. Equipo 1v1, 2v2, 3v3. Al mejor de 3 termina en 2:0. Mascotas OFF en Arena."
        }
      },
      {
        "mode": {
          "en": "Campaign 16 to 20 (2 waves)",
          "pt": "Campanha 16 a 20 (2 ondas)",
          "es": "Campaña 16 a 20 (2 oleadas)"
        },
        "rule": {
          "en": "Winning squad continues to Wave 2 with remaining HP and Energy (shields/buffs/CDs reset). On defeat, surviving enemies keep HP and Energy vs Team 2.",
          "pt": "O time vencedor vai para a Wave 2 mantendo HP e Energia (escudos/buffs/CDs resetam). Se perder, inimigos mantêm HP/Energia contra o Time 2.",
          "es": "El ganador sigue a Oleada 2 con su HP y Energía restantes. Si pierde, los enemigos conservan su HP y Energía."
        }
      },
      {
        "mode": {
          "en": "Campaign 21 to 30 (2 waves)",
          "pt": "Campanha 21 a 30 (2 ondas)",
          "es": "Campaña 21 a 30 (2 oleadas)"
        },
        "rule": {
          "en": "Wave 1 winner rests! Your Team 2 fights Wave 2 100% fresh. Every fight has a 90s time limit.",
          "pt": "O time que vence a Wave 1 descansa! Seu Time 2 enfrenta a Wave 2 100% fresco. Toda luta tem limite de 90s.",
          "es": "¡El ganador de Oleada 1 descansa! Tu Equipo 2 lucha Oleada 2 al 100%. Límite de 90s por combate."
        }
      }
    ]
  },
  "upcomingUpdate": {
    "image": "",
    "heroCountTeased": 20,
    "title": {
      "en": "Upcoming Patch Teaser (+20 Heroes & Possible New Element)",
      "pt": "Prévia do Próximo Patch (+20 Heróis e Possível Novo Elemento)",
      "es": "Avance de Próxima Actualización (+20 Héroes y Posible Nuevo Elemento)"
    },
    "desc": {
      "en": "Confirmed dev spoiler for the upcoming Friday update: 20 new hero portraits teased alongside a possible new element. This wiki discovers elements and roles dynamically so new units plug straight in once stats go live.",
      "pt": "Spoiler oficial para a atualização de sexta-feira: 20 novos heróis mostrados e possível novo elemento. A wiki já lê elementos e classes dinamicamente para receber o patch.",
      "es": "Adelanto confirmado para la actualización del viernes: 20 nuevos héroes mostrados y un posible nuevo elemento. La wiki lee elementos y clases dinámicamente."
    }
  },
  "formations": {
    "1-2-2": {
      "name": "1-2-2 (Campaign & PvP)",
      "slots": [
        {
          "slotId": "front1",
          "pos": {
            "en": "Front 1",
            "pt": "Frente 1",
            "es": "Frente 1"
          },
          "hint": {
            "en": "Solo vanguard absorbing front-line and row pressure (DEF / DR / Taunt)",
            "pt": "Vanguarda solo absorvendo pressão frontal (DEF / Redução de Dano / Taunt)",
            "es": "Vanguardia sola absorbiendo presión frontal (DEF / Reducción / Taunt)"
          }
        },
        {
          "slotId": "mid1",
          "pos": {
            "en": "Middle 1",
            "pt": "Meio 1",
            "es": "Medio 1"
          },
          "hint": {
            "en": "Secondary frontline / shielder (shields stack in one pool with no timer)",
            "pt": "Segunda linha / shielder (escudos acumulam num pool único sem timer)",
            "es": "Segunda línea / escudo (los escudos se acumulan sin temporizador)"
          }
        },
        {
          "slotId": "mid2",
          "pos": {
            "en": "Middle 2",
            "pt": "Meio 2",
            "es": "Medio 2"
          },
          "hint": {
            "en": "Primary DPS carry (e.g. 4 Fury + 3 Precision)",
            "pt": "DPS carry principal (ex: 4 Fury + 3 Precision)",
            "es": "DPS principal (ej: 4 Fury + 3 Precision)"
          }
        },
        {
          "slotId": "back1",
          "pos": {
            "en": "Back 1",
            "pt": "Atrás 1",
            "es": "Atrás 1"
          },
          "hint": {
            "en": "Main Healer (Fury ATK runes boost \"% ATK\" heals; heals never crit)",
            "pt": "Healer principal (runas Fury aumentam curas \"% ATK\"; curas não critam)",
            "es": "Sanador principal (runas Fury mejoran curaciones \"% ATK\"; sin crítico)"
          }
        },
        {
          "slotId": "back2",
          "pos": {
            "en": "Back 2",
            "pt": "Atrás 2",
            "es": "Atrás 2"
          },
          "hint": {
            "en": "Support buffer / energy / control / secondary DPS",
            "pt": "Suporte de buff / energia / controle / 2º DPS",
            "es": "Soporte de mejora / energía / control / 2.º DPS"
          }
        }
      ]
    },
    "1-1-1-1-1": {
      "name": "1-1-1-1-1 (Raid Boss & Abyss)",
      "slots": [
        {
          "slotId": "pos1",
          "pos": {
            "en": "Position 1",
            "pt": "Posição 1",
            "es": "Posición 1"
          },
          "hint": {
            "en": "Lead position (Tank provides -20% Tank Aura while alive)",
            "pt": "Posição líder (1 Tank vivo garante Aura de -20% dano aos não-Tanks)",
            "es": "Posición líder (1 Tanque vivo da Aura -20% daño a no-Tanques)"
          }
        },
        {
          "slotId": "pos2",
          "pos": {
            "en": "Position 2",
            "pt": "Posição 2",
            "es": "Posición 2"
          },
          "hint": {
            "en": "Second slot (Shielder / off-tank / utility)",
            "pt": "Segunda posição (Shielder / off-tank / utilidade)",
            "es": "Segunda posición (Escudo / utilidad)"
          }
        },
        {
          "slotId": "pos3",
          "pos": {
            "en": "Position 3",
            "pt": "Posição 3",
            "es": "Posición 3"
          },
          "hint": {
            "en": "Third slot (Single-target carry DPS)",
            "pt": "Terceira posição (DPS carry de alvo único)",
            "es": "Tercera posición (DPS de objetivo único)"
          }
        },
        {
          "slotId": "pos4",
          "pos": {
            "en": "Position 4",
            "pt": "Posição 4",
            "es": "Posición 4"
          },
          "hint": {
            "en": "Fourth slot (Healer / sustain / CD haste)",
            "pt": "Quarta posição (Healer / sustentação / aceleração)",
            "es": "Cuarta posición (Sanador / aceleración)"
          }
        },
        {
          "slotId": "pos5",
          "pos": {
            "en": "Position 5",
            "pt": "Posição 5",
            "es": "Posición 5"
          },
          "hint": {
            "en": "Rear slot (ATK buffer / Freeze / Takes-more-dmg amplifier)",
            "pt": "Posição final (Buff de ATK / Freeze / debuff +dano recebido)",
            "es": "Posición final (Buff ATK / Congelación / debuff +daño)"
          }
        }
      ]
    }
  },
  "compTemplate": [
    {
      "slotId": "front1",
      "position": "Front 1",
      "title": "Frontline / Tank",
      "recommendedRunes": [
        "Ward (Def +140%)"
      ],
      "goal": "Activate -20% Tank Aura for non-Tanks and absorb hits using DEF + DR.",
      "matchRoles": [
        "Tank",
        "Melee DPS"
      ],
      "preferTags": [
        "damage_reduction",
        "taunt"
      ]
    },
    {
      "slotId": "front2",
      "position": "Middle 1",
      "title": "Shield / Secondary Front",
      "recommendedRunes": [
        "Vigor (Hp +140%)"
      ],
      "goal": "Stack unlimited-duration team shields into one shared pool.",
      "matchRoles": [
        "Tank",
        "Support"
      ],
      "preferTags": [
        "shield"
      ]
    },
    {
      "slotId": "middle3",
      "position": "Middle 2",
      "title": "Primary DPS",
      "recommendedRunes": [
        "4 Fury + 3 Precision",
        "7 Fury"
      ],
      "goal": "Maximize ATK x Skill% x Crit without wasting extra DoT slots (1 DoT max/target).",
      "matchRoles": [
        "Melee DPS",
        "Ranged DPS",
        "Assassin",
        "Mage DPS"
      ],
      "preferTags": [
        "single_target"
      ]
    },
    {
      "slotId": "back4",
      "position": "Back 1",
      "title": "Main Healer",
      "recommendedRunes": [
        "Fury (Atk +140%)"
      ],
      "goal": "Sustain HP (\"% ATK\" heals scale directly with Fury).",
      "matchRoles": [
        "Healer"
      ],
      "preferTags": [
        "heal",
        "cleanse",
        "revive"
      ]
    },
    {
      "slotId": "back5",
      "position": "Back 2",
      "title": "Buffer / Control / Flex",
      "recommendedRunes": [
        "Vigor (Hp +140%)",
        "Swift (Spd +70)"
      ],
      "goal": "Multiply carry output via ATK buffs, Energy (+18/+7), Freeze (+25%), or Vulnerability.",
      "matchRoles": [
        "Support",
        "Healer"
      ],
      "preferTags": [
        "stat_buff",
        "heal",
        "energy"
      ]
    }
  ],
  "pets": {
    "screenshot": "pets/pet_eggs.jpg",
    "gnashmawArt": "pets/gnashmaw.jpg",
    "pityNote": {
      "en": "Divine pet guaranteed on pity (every egg hatched counts toward pity). Active pet buffs add onto Rune % before Awakening and Bonds. Pets are OFF in Arena.",
      "pt": "Pet Divine garantido no pity (todo ovo aberto conta para o pity). Bônus do pet somam aos % de Runa antes de Awakening e Bonds. Pets NÃO contam na Arena.",
      "es": "Mascota Divine garantizada en el pity. Los bonos de mascota se suman al % de Runa antes de Awakening y Bonds. Las mascotas están desactivadas en Arena."
    },
    "samplePet": {
      "name": "Gnashmaw",
      "title": "The Hungry Void",
      "rarity": "Divine",
      "stars": 10,
      "starColors": {
        "gold": 7,
        "blue": 3,
        "pink": 0
      },
      "level": "60 / 60",
      "buffs": [
        {
          "stat": "Attack",
          "value": "+32.3%"
        },
        {
          "stat": "Health",
          "value": "+26.5%"
        },
        {
          "stat": "Defense",
          "value": "+26.5%"
        },
        {
          "stat": "Crit damage",
          "value": "+44.1%"
        }
      ],
      "note": {
        "en": "Reference stats at Lv 60/60 Divine 10★. Active companion buffs apply globally outside Arena.",
        "pt": "Status de referência em Lv 60/60 Divine 10★. Aplica a todos os heróis fora da Arena.",
        "es": "Estadísticas de referencia a Nv 60/60 Divine 10★. Aplica fuera de la Arena."
      }
    },
    "prismheartEgg": [
      {
        "name": "Vesper",
        "rarity": "Mythic",
        "chance": "95.9%"
      },
      {
        "name": "Gnashmaw",
        "rarity": "Divine",
        "chance": "3%"
      },
      {
        "name": "Witch Cat",
        "rarity": "Secret",
        "chance": "1%"
      },
      {
        "name": "Pochito",
        "rarity": "Unusual",
        "chance": "0.1%"
      },
      {
        "name": "Sir Hopsworth",
        "rarity": "Other Egg",
        "chance": "Not in this egg"
      },
      {
        "name": "Gold Ring Pet",
        "rarity": "Other Egg",
        "chance": "Not in this egg"
      }
    ],
    "eggs": [
      {
        "name": "Spirit Egg",
        "cost": "Drop / Event",
        "pool": "Rare to Divine"
      },
      {
        "name": "Epic Egg",
        "cost": "340 Candy",
        "pool": "Epic to Divine"
      },
      {
        "name": "Legendary Egg",
        "cost": "745 Candy",
        "pool": "Legendary to Divine"
      },
      {
        "name": "Mythic Egg",
        "cost": "1,750 Candy",
        "pool": "Mythic+ · Secret chance"
      },
      {
        "name": "Divine Egg",
        "cost": "1,940 Candy",
        "pool": "Mythic+ · Best odds"
      },
      {
        "name": "Prismheart Egg",
        "cost": "Prism Chest only",
        "pool": "Cannot be bought or traded"
      }
    ]
  }
};



// === 151-HERO META TIERS (BY CLASS & MODE) + BEGINNER GUIDE (1-1 TO 20-50) ===
window.WIKI_META_151 = {
  version: "2026-12-24 (179 Heroes)",
  tiersByHero: {
    "Solvane": "SSS", "Velkiros": "SSS", "Aeonar": "SSS", "Shigaru": "SSS",
    "Daimonar": "SSS", "Eschael": "SSS", "Seraphel": "SSS",
    "Zaindros": "SSS", "Lirith & Naema": "SSS", "Yujin": "SSS", "Varek": "SSS",
    "Megira": "SSS", "Haswald": "SSS", "Velune": "SSS",
    "Jehanne": "SSS", "Tessai": "S", "Kairo & Lumi": "SSS",
    "Mister Hallow": "SS", "Karneth": "SS", "Malphias": "SS", "Shizuori": "SS",
    "Sir Galvane": "SS", "Eirwyn": "SS", "Nyx": "SS",
    "Helior": "SS", "Sorin": "SS", "Kageo": "SS",
    "Kolgrim": "SS", "Gerhardt": "SS", "Moshan": "SS", "Shoro": "SS",
    "Lucan": "SS", "Elvira": "SS", "Irisel": "SS", "Hinae": "SS", "Hoshimi": "A",
    "Rosalind": "SS", "Asena": "SS", "Elowen": "SS", "Emperor Zheng": "SS", "Ecrina": "SS",
    "Sister Amabel": "S", "Madaro": "S", "Togane": "S", "Rugan": "S",
    "Qinglan": "S", "Tetsuro": "S", "Vance": "S", "Kazimir": "S",
    "Nova Rae": "S", "Renjiro": "S", "Nera": "S", "Evelith": "S",
    "Thundrax": "S", "Azgareth": "S",
    "Aurum": "S", "Aurelia Quill": "S", "Gryffen": "S", "Valdric": "S", "Rodrigo": "S",
    "Bernhard": "S", "Pyrra": "S", "Maharoth": "S", "Aurelian": "S", "Aquelle": "S",
    "Kazen": "S", "Sukuro": "S", "Teshin": "S", "Igrath": "S", "Kael Shade": "S",
    "Akari": "S", "Noctra": "B", "Tate": "S", "Elisande": "S", "Shunrai": "S",
    "Brakkus": "A", "Kenro": "A", "Harwick": "A",
    "Enjiro": "A", "Naumea": "A", "Nyle": "A", "Sakamori": "A", "Caelan": "A",
    "Hayato": "A", "Dex & Caprice": "A", "Chozen": "A", "Jaxen Asaro": "A",
    "Rajeel": "A", "Bastian Star": "A", "Corvin": "A", "Starric": "A"
  },
  modeHighlights: {
    campaign: ["Aeonar", "Solvane", "Velkiros", "Shigaru", "Sir Galvane", "Zaindros", "Varek", "Lirith & Naema", "Velune", "Jehanne", "Megira", "Haswald", "Helior", "Hoshimi", "Irisel", "Lucan"],
    pvp: ["Aeonar", "Solvane", "Mister Hallow", "Velkiros", "Shizuori", "Sir Galvane", "Nyx", "Zaindros", "Daimonar", "Moshan", "Varek", "Yujin", "Velune", "Haswald", "Tessai", "Helior", "Hinae"],
    raid: ["Aeonar", "Velkiros", "Shigaru", "Eirwyn", "Karneth", "Varek", "Emperor Zheng", "Ecrina", "Helior", "Asena", "Irisel", "Lucan", "Valdric", "Enjiro"],
    abyss: ["Solvane", "Aeonar", "Velkiros", "Shigaru", "Sir Galvane", "Zaindros", "Varek", "Jehanne", "Megira", "Haswald", "Shoro", "Helior", "Lucan", "Hoshimi"],
    tower: ["Aeonar", "Solvane", "Eirwyn", "Shigaru", "Karneth", "Velune", "Varek", "Tessai", "Zaindros", "Lirith & Naema", "Jehanne", "Hoshimi", "Hinae"]
  },
  beginnerGuide: {
    cap: "Stage 1-1 to 65-50 (179 Heroes)",
    unlockNote: "Maharoth unlocks at Tower Floor 100. Elemental Tower requires 2 strong Light heroes. Abyss 400 breaks Stage 20-50.",
    upPriority: [
      { stage: "Early (1-1 to 15-50)", focus: ["Varek", "Akari", "Shoro", "Igrath", "Velune", "Elisande"], note: "Max ONE carry first (Varek/Shoro/Akari), backed by Igrath or Velune + Elisande/Irisel in 1-2-2." },
      { stage: "Mid (16-1 to 40-50)", focus: ["Varek", "Shoro", "Irisel", "Sister Amabel", "Helior", "Maharoth"], note: "Push Tower 100 for Maharoth, then Tower 1000 (Divine Blessings) to clear Abyss 400. Farm Aurora Fragments (200/day in Ch 31+) & Nightmare Co-op." },
      { stage: "Endgame (41-1 to 65-50)", focus: ["Solvane", "Aeonar", "Velkiros", "Mister Hallow", "Karneth", "Sir Galvane"], note: "Build 3–4 full teams for Masked Court (Ch 61–65) and timed DPS races in Hourglass Spire (Tower 3001–4000). Reset pink stars anytime for 100% Star Essence back!" }
    ],
    starterTemplates: [
      { name: "F2P Early Story (No Divines Needed)", heroes: ["Igrath", "Tate", "Akari", "Elisande", "Rosalind"], bond: "Easy Mythic/Legendary 1-2-2" },
      { name: "Varek Carry 1-2-2 (Summon or Market)", heroes: ["Velune", "Varek", "Hoshimi", "Lucan", "Irisel"], bond: "Top Story, Tower & Boss sustain" },
      { name: "Shoro Carry 1-2-2 (2nd Team / Alt)", heroes: ["Jehanne", "Haswald", "Shoro", "Megira", "Helior"], bond: "Strong Assassin + Curse squad" },
      { name: "Tower 100 Unlock (Maharoth Core)", heroes: ["Maharoth", "Varek", "Akari", "Helior", "Irisel"], bond: "+20 Crit DMG (Maharoth at Tower 100)" },
      { name: "Mage & Shield Control Core", heroes: ["Velune", "Elowen", "Seraphel", "Elvira", "Hinae"], bond: "Freeze + Shield + Cleanse sustain" },
      { name: "Boss Burst Core (Exposed + 2x CD)", heroes: ["Maharoth", "Varek", "Emperor Zheng", "Ecrina", "Irisel"], bond: "+30% Exposed & 2x skill recharge" },
      { name: "Christmas Monarch Meta (Endgame)", heroes: ["Sir Galvane", "Solvane", "Aeonar", "Velkiros", "Sister Amabel"], bond: "Secret Tank + Monarch DPS + Secret Healer" },
      { name: "Secret Bosses & Sustain Squad", heroes: ["Maharoth", "Madaro", "Shigaru", "Mister Hallow", "Sister Amabel"], bond: "Bosses Madaro & Shigaru + Amabel heals" },
      { name: "Magma / Multi-Element Synergy", heroes: ["Kolgrim", "Karneth", "Kairo & Lumi", "Helior", "Irisel"], bond: "God + Magma synergy (+11% HP / +10% ATK)" }
    ]
  }
};

window.WIKI_META_151.secretPet = {
  name: "Witch Cat",
  subtitle: "Moonspell Familiar",
  rarity: "Secret",
  image: "pets/witch_cat.jpg",
  maxLevel: "Lv 60 / 60 (10★ Max)",
  buffs: [
    { stat: "Attack", value: "+38.2%" },
    { stat: "Health", value: "+32.3%" },
    { stat: "Defense", value: "+32.3%" },
    { stat: "Crit Damage", value: "+52.9%" }
  ]
};

window.WIKI_META_151.devRules = [
  {
    title: "1. Rune Bosses (Lost Forest Hunts) vs Raid Bosses",
    body: "Rune Bosses are normal fights with real DEF and real element counters (just like campaign bosses). Only Raid Bosses and the World Boss have 0 DEF and ignore elements."
  },
  {
    title: "2. Damage Taken & Damage Reduction Stacking",
    body: "Different \"takes X% more damage\" types multiply: Exposed (only 1 active; a weaker one replaces a stronger one and resets the timer) × Freeze shatter (+25%) × stacking Curses. Damage reduction and the Tank aura also multiply (nothing is added together)."
  },
  {
    title: "3. Per-Hit Max HP Cap (8% / 2% Arena / 20% Boss)",
    body: "Order inside a single hit: Tank aura → Damage Reduction → Exposed / shatter → Max HP cap → Shields. Caps every individual hit (not the whole skill), including damage-over-time ticks."
  },
  {
    title: "4. \"Skill Recharges Twice As Fast\" & Speed",
    body: "Cooldowns run on battle time (real seconds), not turns. The 2× effect halves the cooldown of skills used while it is active (running cooldowns do not speed up). Speed does not shorten cooldowns; it grants more actions so heroes cast sooner once ready."
  },
  {
    title: "5. Permanent & Stacking Debuffs / DoTs",
    body: "The \"1 DoT per target\" cap only applies to Wound / Burn / Poison ticks (one slot, new replaces old). Per-turn ATK/DEF down and stacking Curses are tracked separately and bypass that rule. Stacking \"more damage taken\" effects work on Raid Bosses; only % HP damage, HP swaps, and \"healing hurts\" are disabled on bosses."
  }
];

window.WIKI_META_151.patchNotes = [
  {
    date: "24/12/2026 · 06:30",
    title: "⚔️ Small Changes Today",
    sections: [
      {
        heading: "⚔️ NEW HERO & ANIMATIONS",
        items: [
          "Rikuto joins the summons as a new Divine.",
          "23 of the new heroes now have battle animations."
        ]
      },
      {
        heading: "🌈 AURORA FRAGMENTS & ⭐ PINK STAR RESET",
        items: [
          "Aurora Fragments: up to 200 a day from replays (was 60), in every chapter from 31 on.",
          "Pink Star Reset: resetting pink stars now gives back all your Star Essence, not half."
        ]
      },
      {
        heading: "👹 CO-OP BOSS, 🎅 SKIN & 🔧 FIXES",
        items: [
          "Co-op Boss: looped runs now give full loot and the full gear chance.",
          "Irisel's Christmas Skin: her Snow Grail look is here. Opened Advent door 5? You already own it, just equip it.",
          "Fixes: Tower floors 3001 and up run much smoother."
        ]
      }
    ]
  },
  {
    date: "23/12/2026 · 21:01",
    title: "🎄 ANIME SOULS – THE BIG CHRISTMAS UPDATE",
    sections: [
      {
        heading: "🎁 CHRISTMAS GIFT & 🍀 x5 SUMMON ODDS (UNTIL 25 DEC 21:00 BRT)",
        items: [
          "Christmas Gift in Mail: 500 Soul Relics and 500 Summon Scrolls for everyone who played before this update.",
          "Summon Scrolls: x5 on every hero (Monarch 0.0005%, Secret 0.05%, Divine 0.5%, Mythic 1.25%, Legendary 2.5%, Epic 7.5%, Rare 20%).",
          "Soul Relics: x5 on Mythic (30%), Divine (5%), Secret (0.5%) and Monarch (0.005%), x2 on Legendary (24%).",
          "Prism Chest: x5 on Monarch items (0.48%) and the Prismheart Egg (2.5%)."
        ]
      },
      {
        heading: "⚔️ 28 NEW HEROES (FROM 24 DEC · 11:00 BRT / 15:00 CET)",
        items: [
          "5 Monarchs: Solvane (Eclipse), Mister Hallow (Shadow), Velkiros (Wind/Shadow), Aeonar (Cosmos/Light), Karneth (Magma).",
          "6 Secrets: Malphias (Ember), Shizuori (Wind/Blossom), Sir Galvane (Light), Sister Amabel (first Secret healer, Ember), plus Madaro (Ember) and Shigaru (Shadow).",
          "17 Divines: Togane, Rugan, Qinglan, Tetsuro, Brakkus, Eirwyn, Vance, Kazimir, Nova Rae (Starbloom), Nyx, Kenro, Renjiro, Nera, Evelith, Thundrax (Storm), Harwick, Azgareth."
        ]
      },
      {
        heading: "🎭 CHAPTERS 61-65 & ⏳ HOURGLASS SPIRE (3001-4000)",
        items: [
          "Chapters 61-65 (The Masked Court): hero-only stages with 3 teams (15 heroes) and 4-team Stage 50 bosses (18.5B–28.6B) + Fill all teams button.",
          "Tower Floors 3001-4000 (The Hourglass Spire): timed DPS race (60s down to 30s), Sand Marks (1–3) & 60 chests (~4.1B gold, 145 Soul Relics, 625 Aurora Fragments).",
          "Aurora Stars 4–7 (up to +105% HP/ATK/DEF) + Aurora Star Reset (all Cores + 50% Star Essence refunded for Gems)."
        ]
      },
      {
        heading: "♾️ INFINITE DUNGEON, RUNES, SYNERGY & DEALS",
        items: [
          "Unified SUMMON window with tabs + crystal Prism Chest look (A new tier above Monarch is coming...).",
          "Infinite Dungeon: no daily drop limits, no Limited drops, no Runes (Rune Dust stays), Wave 1,000+ drops no starter sets, per-wave loot table, faster chest collection.",
          "Runes: bag grows from 300 up to 2,000 slots (400 Gems for +100) + Mass salvage (pick many runes or a whole rarity at once).",
          "Elements: Boss Raid, Guild Raid and World Boss now use the new team synergy too. Midnight Masquerade adds 1 Monarch Hero Chest.",
          "Fixes: Monarch item star upgrade hang fixed, single-element filter fixed, Eschael & Seraphel sprite size matched. Coming soon: Trading, Player House, Spirit Fruits."
        ]
      }
    ]
  },
  {
    date: "22/12/2026 · 21:39",
    title: "♾️ ANIME SOULS – INFINITE DUNGEON UPDATE",
    sections: [
      {
        heading: "🏮 INFINITE DUNGEON (NEW)",
        items: [
          "Endless waves that keep running while you play. How deep can you go?",
          "Drops every item in the game except Monarch and Limited: gear, souls, runes, relics and more.",
          "Prism Keys can drop from wave 1,000.",
          "New Loot table with the odds of every single drop.",
          "No daily drop limits, best loot in your first 4 hours each day.",
          "Replaces the Treasure Cavern."
        ]
      },
      {
        heading: "🌪️ 4 NEW ELEMENTS & 👑 MONARCH",
        items: [
          "Wind, Earth, Electric and Cosmos: 28 heroes now have a second element.",
          "Magma: the first rare element (Ember + Earth).",
          "God: strong against every element! Seraphel, Eschael, Zaindros and Kairo & Lumi.",
          "New icons and filters for every element.",
          "👑 UNUSUAL IS NOW MONARCH – The strongest rarity has a new name. Your heroes and items stay the same."
        ]
      },
      {
        heading: "🤝 TEAM SYNERGY, ABYSS & ALSO NEW",
        items: [
          "Team Synergy: teams with matching elements get up to +11% HP and +10% ATK; 5 different elements give a strong bonus too.",
          "Abyss: no more daily limit on Soulbind Fragments; depth drop every 6 hours instead of once a day.",
          "Co-op Extreme: no more 80% Sigil rule for the Prism Key.",
          "Settings: hide other players' Monarch and Secret pull messages.",
          "Midnight Masquerade pack in Deals (until 27 Dec). Shop: Max stays on Max after you buy."
        ]
      },
      {
        heading: "🔧 FIXES & 🔜 COMING SOON",
        items: [
          "40-50 now shows the final boss fight instead of a sudden Defeat.",
          "60-50 no longer gets stuck after losing a team.",
          "Upgrading heroes after an Abyss loss no longer freezes.",
          "Story and Co-op fights no longer run at the same time.",
          "The Co-op Guard button stays in place; pull messages from other servers no longer show twice.",
          "Coming Soon: 🍎 Spirit Fruits (give your heroes a new element) · 🏠 Player House."
        ]
      }
    ]
  },
  {
    date: "20/12/2026 · 15:56",
    title: "🎄 ANIME SOULS – WINTER UPDATE",
    sections: [
      {
        heading: "🌌 10 NEW CHAPTERS (51-60)",
        items: [
          "The Starless Sea (51-55): fight in the Falling Dark and beat the Star Eater with 3 teams.",
          "The Prism Rift (56-60): Unusual heroes and rainbow monsters, with up to 8 enemies at once.",
          "Hero level cap raised to 450."
        ]
      },
      {
        heading: "🗡️ UNUSUAL WEAPONS II",
        items: [
          "10 new Unusual weapons, each with its own passive.",
          "Only from the Prism Chest."
        ]
      },
      {
        heading: "🏰 GUILD CASTLE + GUILD PETS",
        items: [
          "A brand new snowy guild castle.",
          "Feed your guild pet by logging in every day.",
          "Unlock more pets as your guild levels up, and watch them evolve."
        ]
      },
      {
        heading: "📈 LEVEL HALL",
        items: [
          "Level up many heroes at once, no more one by one.",
          "Auto-level option."
        ]
      },
      {
        heading: "☃️ WINTER EVENT (until 26 Dec)",
        items: [
          "Daily quests for Winter Tokens.",
          "Festival Egg in the Winter shop: Glimmerwisp, Duskwing and the ultra-rare Nocthorn.",
          "New look for the Prismheart Egg."
        ]
      },
      {
        heading: "➡️ COMING SOON",
        items: [
          "🏡 Player House",
          "♾️ Infinite Dungeon"
        ]
      }
    ]
  },
  {
    date: "18/12/2026 · 18:41",
    title: "✨ Anime Souls: Update 18 December",
    sections: [
      {
        heading: "New Content & Events",
        items: [
          "✨ 20 NEW HEROES – Every new hero has hand-painted ultimate effects and new attack moves.",
          "🍀 DOUBLE ODDS EVENT (until Mon 21 Dec, 01:00 CET) – 2x odds on scroll summons, Soul Relic summons and the Prism Chest.",
          "🐉 WORLD BOSS: 4 TIMES A DAY – Appears every 6 hours: 00:00, 06:00, 12:00 and 18:00 (CET).",
          "🌈 PRISM KEYS – New Prism Keys page in Deals, showing every Unusual item you can win."
        ]
      },
      {
        heading: "Gifting, Guilds, Summons & Relics",
        items: [
          "🎁 GIFTING – Gift the Soul Pass, +10 Tiers, every Forever Perk and the Monthly Card (Everyone / Friends / Off; duplicates grant Soul Relics).",
          "🏰 GUILDS – New Guild Shop and daily guild check-in rewards.",
          "🎬 SUMMONS – New results screen, new reveal for every rarity, and preloaded summon films.",
          "💎 RELICS – Relic summons now let you pick from 2 Unusual + 2 Secret options."
        ]
      },
      {
        heading: "Fixes",
        items: [
          "Battle streak lines no longer stay on screen.",
          "A full bag no longer loses Guild Shop purchases or check-in rewards.",
          "Items that don't fit in a full bag during a summon now arrive by mail.",
          "The \"A DIVINE HERO!\" pop-up no longer covers the next summon."
        ]
      }
    ]
  },
  {
    date: "15/12/2026 · 21:57",
    title: "🎄 Anime Souls – Winter Update 🎄",
    sections: [
      {
        heading: "New Content",
        items: [
          "🌈 Chapters 31–40 – You're back in the first maps, but the enemies have rainbow buffs! Farm Aurora Fragments → craft Aurora Cores → give your heroes up to 3 Aurora Stars",
          "⚔️ Chapters 41–50 – The Three-Team Trial – Build 3 teams, each wave needs a fresh one",
          "💀 Co-op EXTREME is LIVE – Play solo or with friends (no AI). Every win can drop a Prism Key (70% solo, +10% per extra player, up to 90%). No limit on runs, so you need to be active!",
          "🏟️ Draft Arena – Both players pick heroes from the same pool. Wins give Prism Keys!",
          "🌲 Lost Forest Hunts VI–X – Harder hunts with Secret & Unusual runes + 3 new unique runes"
        ]
      },
      {
        heading: "Advent Calendar 🎁",
        items: [
          "Opens Dec 20! Every door gives a free Christmas hero skin + gifts. Missed a day? Claim it until Dec 31!"
        ]
      },
      {
        heading: "Shop",
        items: [
          "🔑 Prism Keys now in Deals",
          "🐾 Pet Reset – Get back 100% of essence & copies for 100M gold"
        ]
      },
      {
        heading: "Changes",
        items: [
          "Hell Co-op: 15 runs a day (runs 11–15 give half essence)",
          "New Arena menu with all modes + a full rewards page",
          "Loot table shows real icons + daily drop limits",
          "Borders show how you unlocked them",
          "New setting: hide your team in Winning Teams",
          "New home music + a Christmas track (pick it in Settings)"
        ]
      },
      {
        heading: "Fixes",
        items: [
          "Hero select screens load much faster in every mode",
          "Pet menu no longer freezes after a reset",
          "Lots of small fixes"
        ]
      }
    ],
    footer: "Trading is coming soon"
  },
  {
    date: "11/12/2026 · 16:08",
    title: "✨ New Rarities: SECRET & UNUSUAL",
    sections: [
      {
        heading: "New Rarities: Secret & Unusual",
        items: [
          "Two new tiers sit above Divine.",
          "Secret: 0.1% from Soul Relics, 0.01% from Summon Scrolls. Guaranteed by 1,500 relic pulls.",
          "Unusual: the rarest tier in the game. 0.001% from Soul Relics, 0.0001% from Summon Scrolls. Guaranteed by 5,000 relic pulls.",
          "Both have their own animated colours on cards and in the Collection, and pity bars on the Relic Altar.",
          "When anyone pulls a Secret or Unusual hero, every server hears about it."
        ]
      },
      {
        heading: "Shop and VIP",
        items: [
          "Divine Hero Chest now always gives a Divine you don't own yet. Copies only come once you own them all.",
          "VIP Summon Luck: VIP 1–15 get +1% to +30% better Legendary-or-higher chances on scroll and relic pulls. The odds windows show your boosted numbers.",
          "Christmas Hoard: 3 animated frames, 3 banners, chat tags, 1,000 fragments and more.",
          "Neon City Bundle: Neon Circuit frame + 2 banners.",
          "VIP chat tags for VIP 1–15, with a rainbow tag and golden name at VIP 15. Several frames got new animated effects."
        ]
      },
      {
        heading: "Abyss",
        items: [
          "Daily Fragment rewards are 2.5x bigger.",
          "The Daily depth drop replaces the Weekly Descent: your first win of the day pays Fragments by depth."
        ]
      }
    ]
  }
];


window.WIKI_META_151.events = [
  {
    id: "christmas_5x_odds",
    name: { en: "Christmas Special: 5x Pull Odds", pt: "Especial de Natal: 5x Chances de Invocação", es: "Especial de Navidad: 5x Probabilidades" },
    desc: {
      en: "5x Pull Odds on Summon Scrolls, Soul Relics & Prism Chest until Sat 26 Dec, 01:00 CET.",
      pt: "5x Chances de Invocação em Scrolls, Soul Relics e Prism Chest até sáb. 26 dez, 01:00 CET.",
      es: "5x Probabilidades en Scrolls, Soul Relics y Prism Chest hasta sáb. 26 dic, 01:00 CET."
    },
    image: "updates/christmas_5x_odds.jpg",
    schedule: "December 24–26 (CET)",
    startsAt: "2026-12-24T00:00:00+01:00",
    endsAt: "2026-12-26T23:59:59+01:00"
  },
  {
    id: "double_odds",
    name: { en: "Double Odds Event", pt: "Evento de Chances em Dobro", es: "Evento de Probabilidades Dobles" },
    desc: {
      en: "2x odds on scroll summons, Soul Relic summons and the Prism Chest (from the Dec 18 patch notes).",
      pt: "Chances em dobro nas invocações de scroll, Soul Relics e no Prism Chest (das notas do patch de 18/12).",
      es: "Probabilidades x2 en invocaciones de scroll, Soul Relics y el Prism Chest (de las notas del parche del 18/12)."
    },
    endsAt: "2026-12-21T01:00:00+01:00"
  },
  {
    id: "world_boss",
    name: { en: "World Boss: 4 Times a Day", pt: "World Boss: 4 Vezes por Dia", es: "World Boss: 4 Veces al Día" },
    desc: {
      en: "World Boss appears every 6 hours: 00:00, 06:00, 12:00 and 18:00 (CET).",
      pt: "O World Boss aparece a cada 6 horas: 00:00, 06:00, 12:00 e 18:00 (CET).",
      es: "El World Boss aparece cada 6 horas: 00:00, 06:00, 12:00 y 18:00 (CET)."
    },
    schedule: "00:00 · 06:00 · 12:00 · 18:00 CET"
  }
];
window.WIKI_META_151.codes = [
  {
    code: "1KLIKES",
    reward: {
      en: "250 Summon Scrolls, 50 Soul Relics, 100,000 Gold",
      pt: "250 Summon Scrolls, 50 Soul Relics, 100.000 Ouro",
      es: "250 Summon Scrolls, 50 Soul Relics, 100,000 Oro"
    }
  }
];


window.WIKI_META_151.top3TiersByHero = {
  "Aeonar": "SSS",
  "Solvane": "SSS",
  "Velkiros": "SSS",
  "Shigaru": "SSS",
  "Seraphel": "SSS",
  "Kairo & Lumi": "SSS",
  "Lirith & Naema": "SSS",
  "Varek": "SSS",
  "Megira": "SSS",
  "Haswald": "SSS",
  "Zaindros": "SSS",
  "Daimonar": "SSS",
  "Yujin": "SSS",
  "Mister Hallow": "SS",
  "Karneth": "SS",
  "Sir Galvane": "SS",
  "Shizuori": "SS",
  "Malphias": "SS",
  "Eirwyn": "SS",
  "Nyx": "SS",
  "Eschael": "SS",
  "Sorin": "SS",
  "Helior": "SS",
  "Irisel": "SS",
  "Hinae": "SS",
  "Shoro": "SS",
  "Lucan": "SS",
  "Elvira": "SS",
  "Pyrra": "SS",
  "Kolgrim": "SS",
  "Velune": "SS",
  "Sister Amabel": "S",
  "Madaro": "S",
  "Togane": "S",
  "Rugan": "S",
  "Qinglan": "S",
  "Tetsuro": "S",
  "Vance": "S",
  "Kazimir": "S",
  "Nova Rae": "S",
  "Renjiro": "S",
  "Nera": "S",
  "Evelith": "S",
  "Thundrax": "S",
  "Azgareth": "S",
  "Tessai": "S",
  "Aurelian": "S",
  "Kael Shade": "S",
  "Nyle": "S",
  "Maharoth": "S",
  "Gerhardt": "S",
  "Moshan": "S",
  "Asena": "S",
  "Elowen": "S",
  "Emperor Zheng": "S",
  "Ecrina": "S",
  "Bernhard": "S",
  "Kageo": "S",
  "Brakkus": "A",
  "Kenro": "A",
  "Harwick": "A",
  "Akari": "A",
  "Brannoc": "A",
  "Garon": "A",
  "Ravenna": "A",
  "Edrissa": "A",
  "Igrath": "A",
  "Kaito": "A",
  "Marika": "A",
  "Joren": "A",
  "Kenji": "A",
  "Rosalind": "A",
  "Yorin": "A",
  "Bakuha": "A",
  "Aquelle": "A",
  "Kagen": "A",
  "Seo Ha-Rin": "A",
  "Shunrai": "A",
  "Maximus": "A",
  "Aurum": "A",
  "Bastian Star": "B",
  "Enjiro": "B",
  "Naumea": "B",
  "Jehanne": "B",
  "Sakamori": "B",
  "Hildra": "B",
  "Valdric": "B",
  "Chozen": "B",
  "Dex & Caprice": "B",
  "Jaxen Asaro": "B",
  "Shiron": "B",
  "Rodrigo": "B",
  "Silas": "B",
  "Gryffen": "B",
  "Draven": "B",
  "Tsukina": "B",
  "Ripcord": "B",
  "Solgar": "B",
  "Yutaka": "B",
  "Brolgar": "B",
  "Chronelle": "B",
  "Corvin": "B",
  "Tenma": "B",
  "Rajeel": "B",
  "Aurelia Quill": "B",
  "Hayato": "B",
  "Hoshimi": "B",
  "Kyoren": "B",
  "Grit": "B",
  "Kishra": "B",
  "Kurenai": "B",
  "Lucien": "B",
  "Malgrave": "B",
  "Melric": "B",
  "Null Helix": "B",
  "Zaraku": "B",
  "Haru Jin": "B",
  "Arimaru": "B",
  "Gelric": "B",
  "Carmine": "B",
  "Caelan": "B",
  "Kazen": "B",
  "Sukuro": "B",
  "Ryuzo": "B",
  "Tobiko": "B",
  "Azrohn": "C",
  "Kuroki": "C",
  "Rakuro": "C",
  "Volt": "C",
  "Reinholt": "C",
  "Naruse": "C",
  "Glacivar": "C",
  "Hibara": "C",
  "Nitra": "C",
  "Starric": "C",
  "Isamu": "C",
  "Shinro": "C",
  "Kurogane": "C",
  "Rubo": "C",
  "Selene": "C",
  "Vaelgar": "C",
  "Crowan": "C",
  "Tempesta": "C",
  "Edran": "C",
  "Atlas": "C",
  "Noctra": "C",
  "Diablo": "C",
  "Kiyora": "C",
  "Tate": "C",
  "Giovan": "C",
  "Vorgath": "C",
  "Arlen": "C",
  "Kokuren": "C",
  "Hisoro": "C",
  "Elathorn": "C",
  "Morwen": "C",
  "Mortis": "C",
  "Teshin": "C",
  "Shalvia": "C",
  "Makara": "C",
  "Kaida": "C",
  "Elisande": "C",
  "Lindar": "C",
  "Ignis": "C",
  "Arthelle": "C",
  "Marisel": "C",
  "Raiga": "C",
  "Renzo": "C",
  "Scarla": "C",
  "Shiro": "C",
  "Floriane": "F",
  "Rue": "F",
  "Wynne": "F",
  "Zera": "F",
  "Daigo": "F",
  "Kiri": "F",
  "Marina": "F",
  "Tsubaki": "F",
  "Yoon Ju-Ah": "F"
};
