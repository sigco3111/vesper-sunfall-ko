"""The Last Crossing. Original score for the continuous Vesper film.

Times count quarters from the very first exposure. Several measures change
length, carrying the theme across the pace changes without restarting it.
"""
from players import *
o=Stage()
p=o.note
rand=o.rng
# Harmony, written low to high. The outer melody is independently phrased.
#     onset, span, contrabass, inner voices, strength, treble strength
cues=[
 (0,4,'D2 A2 D3 A3 E4',20,10),
 (4,4,'Bb1 F2 D3 A3 F4',26,14),
 (8,4,'A1 F2 C3 A3 E4',28,17),
 (12,2,'C2 G2 E3 G3 D4',33,20),
 (14,4,'D2 A2 F3 A3 E4',34,14),
 (18,2,'Bb1 F2 D3 A3 F4',34,16),
 (20,4,'Bb1 F2 D3 A3 F4',47,24),
 (24,2,'C2 G2 C3 G3 E4',36,20),
 (26,4,'D2 A2 D3 F3 E4',42,19),
 (30,2,'C2 F2 C3 A3 F4',36,18),
 (32,2,'A1 D3 F3 A3 E4',36,15),
 (34,4,'G1 D2 Bb2 G3 D4',47,21),
 (38,2,'Bb1 F2 Bb2 F3 D4',45,21),
 (40,2,'C2 G2 C3 G3 D4',48,25),
 (42,2,'A1 E2 A2 E3 D4',37,14),
 (44,2,'D2 A2 D3 F3 A3',46,20),
 (46,2,'D2 Bb2 D3 G3 Eb4',32,14),
 (48,2,'Eb2 Bb2 Eb3 G3 F4',45,18),
 (50,2,'A1 E2 A2 E3 C#4',32,20),
 (52,2.55,'D2 A2 D3 A3 D4',53,26),
 (55,5,'Bb1 F2 D3 A3 F4',33,16),
 (60,3,'C2 G2 E3 G3 D4',34,22),
 (63,4,'D2 A2 D3 F3 E4',51,27),
 (67,2,'C2 F2 C3 A3 E4',48,21),
 (69,3,'Bb1 F2 D3 F3 C4',37,18),
 (72,4,'G1 D2 B2 G3 D4',26,15),
 (76,4,'C2 G2 C3 E3 D4',42,25),
 (80,4,'F1 C2 F2 A3 C4',56,28),
 (84,4,'E1 C2 G2 G3 E4',49,28),
 (88,4,'D2 A2 D3 F3 A3',53,26),
 (92,4,'Bb1 F2 D3 A3 F4',53,28),
 (96,4,'G1 D2 Bb2 F3 D4',51,28),
 (100,2,'Eb2 Bb2 Eb3 G3 D4',55,29),
 (102,2,'D2 F2 Bb2 F3 D4',48,26),
 (104,4,'C2 G2 E3 G3 D4',57,31),
 (108,2,'A1 E2 A2 E3 C#4',43,24),
 (110,3,'Bb1 F2 D3 A3 F4',59,31),
 (113,2,'C2 G2 C3 E3 D4',55,32),
 (115,4,'D2 A2 D3 F#3 A3',64,35),
 (119,3,'G1 D2 B2 F#3 D4',41,22),
 (122,6,'D2 A2 F#3 A3 E4',28,18),
]
def phrase(part,notes,level=1,transpose=0,**params):
    for k,row in enumerate(notes):
        at,n,length,gain=row[:4]
        local=dict(params)
        if len(row)==5:local.update(row[4])
        local['late']=local.get('late',0)+rand.uniform(-.009,.009)
        p(part,at,key(n)+transpose,length,level*gain,**local)

def bed():
    # Distinct entrances, divisi, bow speed and occasional shared notes.
    for at,d,notes,l,h in cues:
        lo,low,mid,top,air=[key(s) for s in notes.split()]
        hush=at<12 or at in (55,72,119,122)
        stop=at in (18,24,42,46,50,52,108)
        lift=at in (8,12,18,24,32,38,40,46,50,60,69,76,96,102,104,108,113)
        ease=.52 if lift else (-.50 if at in (20,52,115,119,122) else .17)
        duration=d-(.264 if stop else .088)
        end=.173 if stop else (.57 if hush else .29)
        a=.41 if hush else .069
        p('bass',at,lo,duration,l*.79,attack=a,tail=end,rise=ease,late=-.017,soften=1136 if hush else 3620)
        # Bass foundation and octave doubling on loud passages.
        if at>=14 and not hush and at!=46:
            p('cello',at,lo+12,duration,l*.39,pan=.09,attack=.087,tail=end,rise=ease,detune=-3,late=.026,soften=4420)
        p('celloP' if hush else 'cello',at,low,duration,l*.58,pan=.34,
          attack=a*1.3,tail=end,rise=ease,late=.023,soften=2643 if hush else 5110)
        if at not in (0,46,50):
            p('cello',at,mid,duration,h*.78,pan=.207,attack=.358 if hush else .096,tail=end,
              rise=ease,late=.047,soften=1730 if hush else 4040)
        if at not in (0,14,26,44,48):
            p('viola',at,top,duration,h*.74,attack=.425 if hush else .093,tail=end,rise=ease,
              late=.014,soften=2801 if hush else 7113)
        # Leave air for the eye, impacts, landing and wake.
        if at not in (14,24,26,42,44,46,48,50):
            p('violinsP' if hush else 'violins',at,air,duration,h*.65,pan=-.241,
              tail=end+.078,rise=ease,attack=a+.17,soften=5780)
        if 20<=at<24 or at in (34,38,40,52,63,67,80,84,88,92,96,100,102,104,110,113,115):
            p('brass',at,lo+12,duration,l*.40,attack=.108,tail=.239,rise=ease,late=.037,soften=4663)
            p('hornP',at,mid,duration,h*.58,pan=.007,attack=.133,tail=.234,rise=ease,late=.04,detune=3)
        if at in (0,4,8,14,20,26,34,42,48,52,55,60,63,69,72,76,80,88,92,96,100,104,110,115,119,122):
            p('piano',at+.016,lo+12,d+.344,l*.77,pan=-.15,soften=2458)
            p('piano',at+.066,low+12,d+.254,l*.47,pan=.013,soften=3329)
        if at in (14,18,26,30,34,38,40,44,48,52,63,80,88,96,100,104,110,113,115):
            p('brass',at,lo,duration*.67,l*.472,pan=.03,attack=.045,
              tail=.32,rise=-.77,soften=3955,late=-.04)
    # A held upper harmonic travels across the fundamental changes.
    phrase('violinsP',[(.52,'A4',7,11),(6.82,'C5',3.83,13),(10.73,'G4',2.86,13),
          (19.4,'A4',4.6,17),(25.4,'A4',4,10),(33.4,'D5',7.9,13),
          (54.35,'D5',5.78,17),(58.87,'G5',4.23,17),(63.2,'A5',4,16),
          (68.55,'F5',3.4,11),(71.15,'D5',5.51,14),(75.22,'G5',4.66,18),
          (79.7,'C5',8.57,14),(87.52,'A4',7.43,16),(95.8,'D5',7.51,16),
          (103.5,'G5',4.68,20),(109.42,'F5',3.44,17),(112.47,'G5',2.72,19),
          (114.8,'A5',5.46,20),(118.7,'B4',3.28,14),(121.2,'A4',6.8,13)],
          pan=-.03,tail=.53,attack=.31,rise=.19,soften=6882)

def theme():
    # D - A - E - F. The eye, the bell at the beacon and the wing theme
    # all share these intervals. Allow the first two piano notes to ring out.
    first=[(.28,'D5',3.82,66),(1.813,'A4',2.1,46),(3.58,'E5',2.45,49),
           (4.04,'F5',4.61,61),(6.56,'D5',1.9,38),(7.32,'C5',2.28,36),
           (8.075,'A4',3.165,54),(10.53,'C5',2.84,47),(11.555,'G4',2.6,33),
           (12.03,'D5',1.69,51),(13.173,'E5',1.36,37)]
    phrase('piano',first,pan=.083,tail=.79,soften=4925)
    phrase('harp',[(2.54,'D4',2.74,21),(3.07,'A4',1.5,29),(4.082,'D5',3,24),
                   (6.04,'F4',2.56,27),(6.69,'A4',2.11,21),
                   (8.023,'F4',3.72,22),(8.84,'C5',2.1,26),(9.625,'E5',2.19,22),
                   (10.038,'F5',2.3,27),(12.01,'G4',2.7,21),(12.67,'C5',1.67,25),
                   (13.262,'G5',1.67,26)],tail=.78)
    phrase('bell',[(.32,'D6',3.8,12),(4.056,'F6',2.842,10),(8.161,'A5',3.2,11),
                   (12.049,'D6',2.74,9),(20.02,'A5',2.36,16)],pan=-.22,soften=7486)
    phrase('flute',[(4.13,'F4',1.85,20),(6.17,'A4',1.25,26),(7.5,'C5',.47,18),
                   (8.06,'E5',1.9,31),(10,'D5',.825,20),(10.92,'C5',.86,18),
                   (12,'G4',1.18,13)],attack=.12,tail=.183,rise=-.18,soften=5410)
    phrase('hornP',[(8,'F3',2,25),(10,'A3',1.82,26),(12,'C4',1.866,32),
                    (14,'D4',1.45,35),(16,'A3',1.38,25),(18,'F3',1.21,28)],attack=.147,rise=.32)
    # The jump. Withhold the pulse as the camera clears the ravine.
    vault=[(19.92,'F4',1.57,44),(21.53,'C4',.76,31),(22.42,'D4',1.4,46),
           (23.98,'E4',.99,39),(25,'C4',.82,35),(25.97,'D4',1.85,46)]
    phrase('hornP',vault,.95,tail=.177,attack=.105,rise=-.21)
    phrase('violins',vault,.624,12,pan=-.3,late=.035,attack=.155,tail=.292,soften=7760)
    phrase('flute',[(20.16,'A4',1.12,25),(21.54,'D5',1.53,20),
                    (23.1,'F5',.734,20),(24.01,'G5',.862,24),(25.04,'E5',.72,17)],tail=.138)
    # Antiphonal calls up the climb. Violas answer the horns.
    ascent=[(26.06,'D4',1.71,27),(28.13,'A3',1.62,24),
            (30.06,'C4',1.777,34),(32.07,'F4',1.394,31),
            (33.97,'G4',2.19,36),(36.29,'D4',.58,26),(37,'F4',.884,29),
            (38.06,'Bb4',1.1,37),(39.555,'A4',.38,32),(40,'G4',1.23,36),
            (41.46,'E4',.44,27),(42.09,'D4',1.5,25)]
    phrase('viola',ascent,pan=.092,tail=.213,soften=5167)
    phrase('horn',[(28.11,'D3',1.67,21),(30.1,'A3',1.48,19),(32.15,'D4',1.39,20),
                  (34.08,'G3',1.56,33),(36.02,'Bb3',1.67,30),(38,'D4',1.49,37),
                  (40,'E4',1.65,41),(42,'A3',1.13,28)],attack=.086,tail=.182,soften=4704)
    phrase('violins',[(34,'Bb4',1.92,20),(36,'D5',1.77,19),(38,'F5',1.9,23),
                     (40,'G5',1.67,25),(41.983,'E5',.93,15)],tail=.328,rise=.22,soften=5977)
    # The warden. An unresolved second hangs over the brief charge.
    phrase('brass',[(42.026,'A2',.75,37),(43.49,'E3',.31,29),(44,'D3',1.395,42),
                   (45.467,'D3',.32,33),(47.047,'Eb3',.689,32),(48,'Eb3',.876,40),
                   (49.4,'Bb2',.355,21),(50.04,'E3',.97,35),(51.48,'C#3',.235,25),
                   (52.01,'D3',1.21,49)],attack=.024,tail=.224,pan=.266,rise=-.41)
    phrase('violins',[(43.1,'A4',2.36,13),(45.98,'Bb4',1.84,18),(48.03,'G4',1.83,19),
                     (49.943,'C#5',1.68,27),(52.07,'D5',2.66,23)],tail=.239,rise=.52)
    # Reprise at the orrery, into the opening wings.
    reprise=[(55,'D5',3.5,54),(56.49,'A4',2.34,44),(58.52,'E5',1.38,41),
             (59.04,'F5',2.52,47),(60.01,'G5',2.42,49),(61.583,'E5',2.43,36),
             (62.539,'C5',1.97,32),(63,'A5',3.95,46),(65.44,'D5',2,27)]
    phrase('piano',reprise,pan=.04,tail=.694,soften=5618)
    phrase('bell',[(55,'D6',4.38,21),(56.49,'A5',2.42,13),(58.522,'E6',1.74,11),
                   (59.021,'F6',2.745,12),(60.018,'G6',2.48,14),(63,'A6',3.45,16),
                   (67.021,'C6',2.54,10),(72,'D6',2.9,15)],pan=.234,soften=6692)
    phrase('flute',[(55.017,'D5',1.265,21),(56.53,'A4',1.95,21),(58.51,'E5',.42,18),
                    (59,'F5',.887,23),(60.01,'G5',1.54,22),(61.513,'E5',1.14,20),
                    (63,'A5',2.328,22)],pan=.128,attack=.081,tail=.227)
    phrase('cello',[(55,'D3',1.54,30),(56.56,'F3',1.17,26),(58,'A3',1.857,32),
                    (60,'G3',1.364,30),(61.48,'C4',1.39,27)],pan=.185,attack=.206,tail=.249)
    wings=[(59.937,'G3',1.52,40),(61.53,'A3',.87,33),(62.483,'C4',.415,30),
           (63,'D4',2.38,50),(65.506,'A3',1.21,36),(67,'C4',1.69,46),
           (69,'F4',1.34,42),(70.483,'D4',1.135,32)]
    phrase('horn',wings,pan=-.152,attack=.074,tail=.24,soften=6000)
    phrase('violins',wings,.68,12,pan=-.36,attack=.178,tail=.302,late=.031)
    phrase('hornP',[(63,'A3',2.765,25),(66,'F3',.83,20),(67,'A3',1.67,26),
                    (69,'Bb3',1.67,23)],pan=.082,tail=.29)
    # Skim the river. A solo woodwind and scattered high strings replace
    # the low ensemble for four beats before the rising theme.
    phrase('flute',[(71.88,'D5',1.4,37),(73.46,'A4',.87,22),(74.44,'B4',1.44,32),
                    (76.02,'C5',1.43,35),(77.52,'D5',1.04,26),(78.56,'E5',1.2,29),
                    (80,'F5',2.2,31)],pan=.198,tail=.168)
    phrase('piano',[(72,'D5',3.4,37),(73.449,'A4',2.59,30),(74.531,'B4',2.1,31),
                    (76,'G4',2.33,39),(77.53,'C5',1.91,32),(78.562,'E5',1.94,35)],soften=5054)
    # Full melody, orchestrated in octaves. A four-bar answer turns to the
    # major mediant over the last gate and resolves on the original interval.
    lead=[(76,'G3',1.39,40),(77.48,'C4',.9,34),(78.532,'E4',1.331,40),
          (79.953,'F4',2.41,53),(82.54,'C4',1.212,42),
          (83.968,'G4',2.284,57),(86.29,'F4',.66,39),(87.014,'E4',.852,41),
          (88,'D4',2.243,51),(90.388,'A3',1.08,43),(91.53,'C4',.39,36),
          (92,'F4',2.15,55),(94.26,'E4',.589,38),(95,'D4',.81,38),
          (96,'Bb3',1.868,47),(98.01,'D4',.897,39),(99,'F4',.85,46),
          (100,'G4',1.87,55),(102.023,'F4',1.235,49),(103.48,'D4',.414,37),
          (104,'E4',1.89,47),(106,'G4',1.5,52),(107.54,'E4',.36,34),
          (108,'C#4',1.39,46),(110.028,'D4',1.351,55),(111.48,'A3',1.23,47),
          (113,'E4',1.783,56),(114.979,'F#4',3.671,63),
          (119,'G4',1.417,40),(120.518,'E4',1.24,32),(121.994,'D4',3.93,31)]
    for i,(at,n,d,v) in enumerate(lead):
        wide=at>=79.9 and at<119
        atk=.055 if d<.8 else .085
        shape=.12 if d>=1.2 else -.27
        if at>=115:shape=-.51
        p('horn' if wide else 'hornP',at,n,d,v,attack=atk,pan=-.16,tail=.204,rise=shape,soften=5812)
        if d>1.1 and wide:
            p('hornP',at,n,d*.981,v*.53,detune=-5,late=.026,pan=.12,tail=.27,attack=.162,rise=shape,alt=1)
        p('violins',at,key(n)+12,d,v*(.73 if wide else .52),attack=atk+.035,tail=.229,
          late=.016,pan=-.333,rise=shape,soften=7720)
        if wide and d>1:
            p('violins',at,key(n)+12,d,v*.346,attack=.154,tail=.274,
              late=.052,pan=.286,alt=1,detune=5,rise=shape,soften=6934)
        if wide:
            p('viola',at,key(n),d,v*.41,pan=.13,late=.033,detune=-4,tail=.163,rise=shape)
    phrase('flute',[(83.976,'G5',1.51,18),(86.48,'E5',1.36,19),
                    (92.07,'F5',2.36,21),(96.063,'Bb4',2.2,19),(100.102,'G5',1.677,25),
                    (106.015,'G5',1.59,22),(110.092,'D5',1.52,24),(113,'E5',1.515,25),
                    (115.069,'F#5',3.441,30),(119.03,'G5',1.355,22),(120.499,'E5',1.147,20),
                    (122.03,'D5',3.9,21)],attack=.154,tail=.351,pan=.196)
    # A descending countermelody in the cellos, off the brass rhythm.
    phrase('cello',[(80.014,'A3',1.844,31),(82,'F3',1.55,26),(84,'E3',1.95,31),
                    (86,'G3',1.75,27),(88.02,'A3',1.885,32),(90,'F3',1.95,29),
                    (92,'D3',1.625,31),(94,'F3',1.835,27),(96,'G3',1.475,32),
                    (97.5,'F3',1.27,26),(99,'D3',.85,29),(100,'Bb3',1.937,34),
                    (102,'A3',1.62,32),(104,'G3',1.66,31),(106,'C4',1.265,29),
                    (108,'E3',1.532,34),(110,'F3',2.637,34),(113,'G3',1.89,35),
                    (115.03,'A3',3.67,41),(119.07,'B3',1.841,24),(122.024,'A3',3.65,19)],
                    pan=.347,attack=.081,tail=.221)
    # No final hit on the title. Carry the flight into the last piano decay.
    phrase('piano',[(115.018,'F#5',3.961,54),(116.516,'A5',3.8,35),
                  (119.057,'G5',2.755,48),(120.542,'E5',2.63,42),(122,'D5',5.91,59),
                  (123.491,'A4',4.29,32),(124.58,'E4',3.27,22),(125.07,'D4',3.45,32)],tail=.91,soften=5366)
    phrase('bell',[(115.142,'D6',4.97,22),(119.076,'G6',2.9,11),
                  (122.016,'D6',5.9,16),(123.56,'A5',3.6,8)],pan=.086,soften=7297)

def figures():
    def sweep(at,notes,period,power,fall=1.0,pan=.32):
        for j,n in enumerate(notes.split()):
            p('harp',at+period*j,n,2.23,power*(fall**j)*rand.uniform(.83,1.04),
              pan=pan+.07*np.sin(j*1.1),late=rand.uniform(-.008,.008),tail=.63,soften=8265)
    sweep(19.31,'Bb2 F3 A3 D4 F4 A4 C5 D5 F5 A5',.087,24,1.008)
    sweep(22.02,'F4 A4 D5 F5',.3333,21,.964,-.13)
    sweep(24,'C4 E4 G4 C5 E5',.227,25,.92)
    sweep(33.45,'D3 G3 Bb3 D4 G4 A4 Bb4',.087,22,1,-.21)
    sweep(37.58,'F3 Bb3 D4 F4 A4 Bb4',.084,18,.98)
    sweep(41.49,'C5 G4 E4 C4 G3 C3',.091,19,1)
    sweep(54.052,'Bb2 F3 A3 Bb3 D4 F4 A4 C5 D5 F5 A5 D6',.0866,31,1.001,-.174)
    sweep(56.558,'F4 D5 F5 C5',.327,24,.941)
    sweep(59.173,'C3 G3 C4 E4 G4 D5 E5 G5 C6',.111,26,.96,-.231)
    sweep(62.516,'D3 A3 D4 F4 A4 E5 F5 A5',.071,24,1.02)
    sweep(66.58,'A3 C4 F4 A4 C5 F5',.083,22,.98)
    sweep(68.72,'F5 D5 A4 F4 D4 Bb3 A3 F3',.141,25,.963,-.214)
    sweep(71.93,'G3 D4 G4 B4 D5 A5',.111,31,.91)
    sweep(73.25,'A4 B4 D5 A5',.254,21,.97,-.148)
    sweep(75.971,'C3 G3 E4 G4 C5 E5 G5',.169,28,.95)
    sweep(79.348,'F3 A3 C4 F4 A4 C5 E5 F5 A5',.086,22,1.013)
    sweep(87.512,'A3 D4 E4 F4 A4 D5 F5',.092,19,.95)
    sweep(91.326,'Bb2 F3 Bb3 D4 F4 A4 C5 D5 F5',.093,20,1)
    sweep(99.375,'Eb3 Bb3 Eb4 G4 Bb4 D5 Eb5 G5',.093,24,1)
    sweep(104.021,'C4 E4 G4 C5 D5 G5',.123,26,.972,-.126)
    sweep(109.614,'F3 Bb3 D4 F4 A4 D5 F5',.073,25,.985)
    sweep(114.217,'D3 A3 D4 F#4 A4 D5 E5 F#5 A5 D6',.092,25,1.019)
    sweep(118.89,'D6 B5 A5 G5 F#5 D5 B4 A4 G4',.145,21,.949,-.084)
    sweep(121.82,'D3 A3 F#4 A4 D5',.064,24,.914)
    # Spiccato patterns are voiced from the current harmony. The low figures
    # propel the gallop and climb, the treble figures take over in mid-air.
    for at,d,notes,l,h in cues:
        bass,low,mid,high,air=[key(s) for s in notes.split()]
        root=bass
        while root<38:root+=12
        while low<43:low+=12
        while mid<47:mid+=12
        while high<55:high+=12
        while air<60:air+=12
        if at in (12,14,18,26,30,32,34,38,40,42,44,48,50,60,63,67,69,76,80,84,88,92,96,100,102,104,108,110,113):
            pattern=[0,2,1,0,1,2,3,1] if at%4 else [0,1,2,0,1,0,2,1]
            stop=at+d-(.77 if at in (18,42,44,50,69,108) else .04)
            for j in range(int(2*d)):
                point=at+j*.5
                if point>stop:break
                voice=[root,low,mid,high][pattern[j%8]]
                vel=[1,.55,.69,.91,.495,.83,.57,.62][j%8]
                vol=vel*(33 if at<60 else 28)*rand.uniform(.9,1.1)
                if at in (12,60,76):vol*=.39+.6*j/(2*d)
                if at in (48,50):vol*=.74
                p('celloS',point,voice,.295+vel*.081,vol,pan=.316,
                  late=rand.uniform(-.013,.008),detune=rand.integers(-4,4),alt=j%3==2,
                  tail=.14,soften=4872)
                if vel>.8:
                    p('celloS',point,voice,.294,vol*.54,pan=-.089,late=rand.uniform(.012,.023),
                      detune=-6,alt=1,tail=.125,soften=4302)
        if at in (30,32,34,38,40,44,46,48,50,63,67,76,80,84,88,92,96,100,102,104,108,110,113):
            vector=[mid+12,high,air,low+24]
            for j,n in enumerate(vector):
                while n<58:n+=12
                while n>78:n-=12
                vector[j]=n
            vector.sort()
            peak=21 if 46<=at<=50 or at>=80 else 17
            steps=[0,2,1,3,2,1,2,0,1,3,2,0,3,2,1,2] if at%4==0 else [0,1,3,1,2,0,1,3,0,2,1,2,3,1,2,1]
            for j in range(int(4*d)):
                if (at<38 or at in (63,67,76)) and j%2==0:continue
                if at in (46,50,108) and j>4:break
                if at==44 and j>3:break
                point=at+.25*j
                n=vector[steps[j%16]]
                dyn=[1,.48,.693,.855,.62,.492,.89,.51][j%8]
                v=peak*dyn*rand.uniform(.89,1.044)
                p('violinsS',point,n,.218,v,pan=-.384 if j%2==0 else -.171,alt=j%3==1,
                  late=rand.uniform(-.008,.014),detune=rand.integers(-4,5),tail=.135,soften=6070)
    # One uninterrupted run into the vault and short pan across the strings.
    for i,n in enumerate('A3 D4 F4 A4 C5 D5 E5 F5 G5 A5'.split()):
        p('violinsS',19.183+.091*i,n,.184,18+i*.51,pan=-.25+i*.029,tail=.2,soften=6258)
    for i,n in enumerate('G3 C4 E4 G4 C5 E5 G5'.split()):
        p('violinsS',78.989+.143*i,n,.205,16+i*.865,pan=.16-i*.069,tail=.184)

def rhythm():
    # Tuned skins and a concert bass drum. The travel rhythm groups the
    # quavers in threes and twos, anticipating many of the beast's footfalls.
    def drum(kind,t,v=60,length=1.76,pan=0,speed=1.,**extra):
        if 'late' not in extra:extra['late']=float(rand.uniform(-.008,.006))
        p(kind,t,0,length,v,pan=pan,speed=speed,**extra)
    def large(at,v,n='D2',crash=0):
        hz=freq(n)
        drum('boom',at,v,3.91,speed=.91 if n=='D2' else .84,pan=0,tail=.82,soften=5343)
        drum('timpaniLow',at,v*.651,2.91,speed=hz/89.5,pan=-.128,tail=.64,late=.022)
        drum('timpani',at,v*.41,1.83,speed=hz*2/142.5,pan=.24,late=-.013)
        drum('skin',at,v*.61,1.82,speed=.864,pan=.195,late=.018)
        if crash:drum('cymbal',at,crash,4.85,speed=.885,pan=-.167,tail=.87,late=.013)
    def mid(at,v,other=0):
        low=.844 if other else .937
        drum('toms',at,v*.972,speed=low,pan=.22 if other else -.14)
        drum('skin',at,v*.816,speed=low*.94,pan=-.27 if other else .292,late=.011)
        drum('deep',at,v*.744,1.68,speed=low,pan=.03,late=-.013,tail=.489,soften=3286)
    def hit(at,v,other=0):
        drum('stick' if other else 'hightom',at,v,1.39,pan=-.336 if other else .345,speed=.865 if other else .916)
        drum('skin',at,v*.483,1.17,pan=.35 if other else -.23,speed=1.098,late=.023)
    def turn(at,v,span=1.):
        for j,(offset,w) in enumerate([(-1,.812),(-.735,.56),(-.49,.82),(-.227,1)]):
            hit(at+span*offset,v*w,j%2)
    # A bow on suspended metal leads each release.
    for at,d,v in [(4,2,8),(8.054,2.96,12),(13.55,2.8,14),(20,1.927,23),
                   (26,1.814,17),(34.51,2.43,20),(42,1.63,16),(47.95,1.17,17),
                   (52,.94,15),(54.991,2.762,24),(59.96,2.93,18),(63.061,2.88,23),
                   (66.994,2.16,17),(71.991,2.05,24),(76,1.947,14),(80,3.41,27),
                   (88.01,2.94,21),(92,2.58,18),(99.99,2.74,25),(104,1.857,19),
                   (109.987,2.13,22),(114.975,3.06,27),(121.98,2.82,13)]:
        drum('shimmer',at,v,d,.295 if at<65 else -.277,.762,reverse=True,bus='air',soften=11363)
    for at,d,v in [(12.19,3.81,24),(19.945,1.54,32),(25.954,1.734,41),
                   (33.915,2.17,45),(41.87,2.78,50),(47.85,.931,29),(51.918,1.31,32),
                   (62.864,2.21,39),(66.92,1.541,31),(79.915,2.364,45),(87.901,1.614,42),
                   (99.9,1.496,42),(103.97,1.617,37),(109.91,1.673,41),(114.907,1.739,47)]:
        drum('roll',at-d,v,d,pan=-.067,speed=.934,attack=.276,tail=.134,rise=.939,soften=3733)
    # Arrival accents, with actual rests over the jump, pulse and skim.
    for at,v,n,crash in [
        (13.54,66,'D2',0),(20,57,'Bb1',21),(26,91,'D2',19),(30,57,'C2',0),
        (34.54,81,'G1',25),(38,72,'Bb1',0),(42,81,'A1',14),
        (44,90,'D2',20),(48,96,'Eb2',14),(52,108,'D2',36),
        (55,63,'Bb1',20),(60,58,'C2',0),(63,93,'D2',24),(67,84,'C2',19),
        (72,49,'G1',8),(76,58,'C2',0),(80,104,'F2',33),(84,74,'E2',0),
        (88,98,'D2',26),(92,84,'Bb1',21),(96,88,'G1',23),(100,93,'Eb2',29),
        (104,90,'C2',21),(108,74,'A1',0),(110,102,'Bb1',34),(113,74,'C2',12),
        (115,114,'D2',38),(119,49,'G1',11)]:
        large(at,v,n,crash)
    for at,v in [(7.994,38),(10.486,25),(12.04,38),(15.488,65),(16.975,57),
                 (18.024,61),(18.99,38),(24,36),(27.53,57),(28.54,49),(29.496,33),
                 (31.494,53),(32.5,51),(33.55,45),(36,64),(37.51,58),(39.52,58),
                 (40,69),(41,52),(43.491,67),(45.5,62),(47.525,46),(49.513,53),
                 (50.513,53),(51.501,36),(56.54,32),(61.49,41),(62.486,53),
                 (64.507,65),(65.498,46),(66.484,57),(68.51,48),(69.517,42),
                 (74.475,28),(77.51,41),(78.5,39),(112,65),(113.542,45),(114.04,55)]:
        mid(at,v,int(at*2)%3==0)
    for at,amp in [(14,37),(26,39),(30,37),(34,47),(38,44),(44,42),(48,36),
                   (63,43),(76,38),(80,50),(84,48),(88,53),(92,48),(96,50),
                   (100,52),(104,50),(110,45)]:
        for j,(off,w) in enumerate([(.535,.63),(1,.91),(1.744,.608),(2.506,1),(3,.76),(3.5,.815)]):
            if at in (44,48) and off>1.45:break
            if at in (110,14) and off>2.6:break
            hit(at+off,w*amp,j%2)
        if 80<=at<108:
            mid(at+1.48,amp*1.29,1)
            mid(at+2.986,amp*1.28)
            if at in (84,92,100,104):mid(at+2.055,amp*.8,1)
    for at,v,d in [(14,38,1.42),(18,28,.586),(26,38,1.084),(34.55,48,1.13),
                   (42,43,1.45),(44,41,.97),(48,34,.643),(52,39,.778),(63,41,.856),
                   (67,38,1.28),(80,48,1.32),(88,43,.81),(96,45,1.21),(100,46,1.3),
                   (104,52,1.41),(110,47,.97),(115,53,1.46)]:
        turn(at,v,d)
    for at,v in [(8,29),(26,29),(42,41),(48,30),(52,54),(55,26),(63,47),
                 (80,44),(92,32),(100,41),(110,47),(115,54)]:
        drum('gong',at,v,6.871,pan=-.104,speed=.77,tail=.853,soften=5293,bus='air')

if __name__=='__main__':
    bed()
    theme()
    figures()
    rhythm()
    o.save()
    export('dry',sum(o.buses.values())*.67)
