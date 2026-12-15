// Catchphrases: pull one of these players and the pack shouts his line instead of RIP!, and his sticker
// carries a one-line story. Base player ids; the same on every card of him.
export interface Catchphrase {
  /** The comic word shouted when he comes out of a pack (keep it short). */
  shout: string;
  /** One line for his sticker profile. */
  story: string;
}

export const CATCHPHRASES: Record<string, Catchphrase> = {
  dia_ali: { shout: 'WHO?!', story: "Signed on a phone call from 'George Weah'. Lasted 53 minutes." },
  balotelli_mario: { shout: 'WHY ALWAYS ME?', story: 'Fireworks in the bathroom, a T-shirt for the ages, and the assist for 93:20.' },
  bendtner_nicklas: { shout: 'LORD!', story: 'The greatest striker in the world, according to one reliable source: himself.' },
  karius_loris: { shout: 'OOPS!', story: 'Kyiv, 2018. We do not talk about Kyiv.' },
  arrizabalaga_kepa: { shout: "NOT COMING OFF!", story: 'Wembley, 2019: the keeper who refused the substitution.' },
  carroll_andy: { shout: '£35M!', story: 'Arrived by helicopter on deadline day. The ponytail followed.' },
  adebayor_emmanuel: { shout: 'KNEE SLIDE!', story: 'Ran the length of the pitch to celebrate in front of his old fans.' },
  jones_phil: { shout: 'FACES!', story: 'Every block, every header, every expression: a meme.' },
  dejong_nigel: { shout: 'KUNG FU!', story: 'Played every ball like it owed him money.' },
  traore_djimi: { shout: 'THE TURN!', story: 'A Champions League winner. Also that pirouette own goal.' },
  eboue_emmanuel: { shout: 'BOOED OFF!', story: 'Subbed on, subbed off, and loved forever by his teammates.' },
  cisse_djibril: { shout: 'BLEACHED!', story: 'Dyed hair, lightning pace, and a penalty in Istanbul.' },
  boumsong_jeanalain: { shout: '£8M!', story: "Newcastle's January centre-back. A cautionary tale." },
  shelvey_jonjo: { shout: 'HALFWAY LINE!', story: 'Would shoot from anywhere. Sometimes it went in.' },
  obimikel_john: { shout: 'ONE GOAL!', story: 'Seven seasons, a Champions League, and the rarest goal in football.' },
  flamini_mathieu: { shout: 'BIOFUEL!', story: 'Midfield terrier and, apparently, an industrial chemicals tycoon.' },
  babel_ryan: { shout: 'TWEETED!', story: 'Super-sub, rapper, and the man who photoshopped Howard Webb.' },
  benjani_benjani: { shout: 'MISSED THE FLIGHT!', story: "Deadline day 2008: the transfer that nearly didn't land." },
  diaby_abou: { shout: 'IF FIT...', story: 'Had everything. Except a run of fitness.' },
  pennant_jermaine: { shout: 'WRONG CITY!', story: 'Once left a Porsche at a Spanish train station for weeks.' },
  townsend_andros: { shout: 'SCREAMER!', story: 'Thirty yards, top bins, every single season.' },
  lingard_jesse: { shout: 'J-LINGZ!', story: 'Six months at West Ham turned into a one-man highlights reel.' },
  gervinho_gervinho: { shout: 'FOREHEAD!', story: 'Pace to burn and a finish to forget.' },
  januzaj_adnan: { shout: 'NEXT BIG THING!', story: 'Two goals at Sunderland and the whole country fell in love.' },
  richards_micah: { shout: 'HA HA HA!', story: 'A title winner first, the best laugh in punditry second.' },
  sakho_mamadou: { shout: 'MAMA!', story: "Palace's favourite: hugs, headers and huge celebrations." },
  taylor_steven: { shout: 'HANDBALL!', story: 'Tried to argue he had been shot.' },
  taarabt_adel: { shout: 'SHOWBOAT!', story: 'Nutmegged the Championship, then the Premier League.' },
  traore_adama: { shout: 'BABY OIL!', story: 'So strong his arms are oiled so defenders slide off.' },
  crouch_peter: { shout: 'ROBOT!', story: 'Six foot seven of volleys, headers and that dance.' },
  ferguson_duncan: { shout: 'DUNC!', story: 'Caught a burglar in his own house. The burglar regretted it.' },
  dicanio_paolo: { shout: 'VOLLEY!', story: 'The scissor-kick against Wimbledon, and plenty more besides.' },
  asprilla_faustino: { shout: 'SOMERSAULT!', story: 'Arrived in the snow in a fur coat. Scored a Champions League hat-trick.' },
  yakubu_aiyegbeni: { shout: 'FEED THE YAK!', story: 'Seventy-plus Premier League goals and a chant to match.' },
  odemwingie_peter: { shout: 'LOFTUS ROAD!', story: 'Drove to QPR on deadline day to sign himself. They had not agreed a fee.' },
};
