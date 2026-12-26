"""Colour, window pattern and metal of every hotel front -> skins.json"""
import json
s={}
def a(keys,**k):
    for q in keys.split(): s[q]={**dict(bay=4,storey=3.2,fw=.7,fh=.6,lit=.35,metal=.4),**k}
a('mandalay_tower w_tower',wall=0xe2c78c,glass=0xd99a2b,bay=4,storey=3.25,fw=.97,fh=.8,metal=.93,lit=.3)
a('trump',wall=0xd9a64a,glass=0xd99a2b,fw=.96,fh=.85,metal=.95,lit=.22)
a('wynn encore',wall=0x9a6a44,glass=0x6e3f22,fw=.97,fh=.74,metal=.92,lit=.28)
a('aria_main aria_north aria_wing_1 aria_wing_2 aria_wing_3 vdara_1 vdara_2 vdara_3',wall=0xaab4ba,glass=0x6f8794,fw=.96,fh=.8,metal=.88,lit=.3)
a('waldorf',wall=0xb8c0c4,glass=0x7d919c,fw=.95,fh=.82,metal=.85)
a('cosmo_chelsea cosmo_boulevard',wall=0x9fb0bb,glass=0x3d5f78,fw=.94,fh=.78,metal=.8,lit=.42)
a('fontainebleau',wall=0x6d8fa8,glass=0x2f5f86,fw=.97,fh=.88,metal=.88,lit=.3)
a('resorts_world',wall=0x8a2f2a,glass=0x7a1d1a,fw=.96,fh=.8,metal=.8,lit=.3)
a('elara martin palms_place sky_las_vegas allure signature_1 signature_2 signature_3',wall=0xb7c6d0,glass=0x3f6b88,fw=.9,fh=.72,metal=.7)
a('veer_west veer_east',wall=0xc9ab3a,glass=0x7c8a78,fw=.86,fh=.8,metal=.6)
a('circa o_ea652',wall=0x2a2c30,glass=0x101418,fw=.94,fh=.7,metal=.6)
a('rio_masquerade rio_ipanema',wall=0x7e2a3a,glass=0x3b2f73,fw=.95,fh=.6,metal=.75)
a('mgm_grand mgm_grand_steps mgm_grand_west',wall=0x2f9a72,glass=0x0f5a43,bay=4.2,storey=3,fw=.93,fh=.66,metal=.55,lit=.36)
a('nyny_empire nyny_chrysler nyny_4 nyny_8',wall=0xc9bda6,glass=0x2f3a40,bay=2.6,fw=.5,fh=.62,metal=.2)
a('nyny_1 nyny_7 nyny_3',wall=0x8d4a34,glass=0x2f3a40,bay=2.8,fw=.5,fh=.6,metal=.2)
a('nyny_2 nyny_5 nyny_6',wall=0xb59a78,glass=0x2f3a40,bay=2.7,fw=.5,fh=.6,metal=.2)
a('excalibur_north_tower excalibur_south_tower excalibur_turret_1',wall=0xd9cfbd,glass=0x55656c,bay=3.9,storey=2.95,fw=.38,fh=.46,metal=.15,lit=.36)
a('luxor_west_tower luxor_east_tower luxor_steps_1 luxor_steps_3 luxor_steps_5 luxor_steps_7',wall=0x5d4a38,glass=0x17191b,bay=4,storey=3,fw=.95,fh=.66,metal=.7,lit=.36)
a('bellagio bellagio_cupola bellagio_spa',wall=0xeadcc0,glass=0x4c5a60,bay=3.8,fw=.5,fh=.6,metal=.2)
a('caesars_palace caesars_augustus caesars_octavius caesars_forum_tower',wall=0xeee6d6,glass=0x46606c,bay=3.8,fw=.55,fh=.62,metal=.25)
a('venetian palazzo venezia paris versailles',wall=0xe3cfa9,glass=0x44525a,bay=3.6,fw=.5,fh=.58,metal=.2)
a('planet_hollywood planet_hollywood_n planet_hollywood_s grand_chateau hgv_boulevard park_mgm',wall=0xd7c4a4,glass=0x3e4f5a,bay=3.9,fw=.62,fh=.58,metal=.3)
a('flamingo_1 flamingo_2',wall=0xe8cdbd,glass=0x9a5a5a,bay=4,fw=.85,fh=.6,metal=.45)
a('treasure_island',wall=0xe6b89a,glass=0x5a4a44,bay=3.6,fw=.5,fh=.55,metal=.2)
a('hard_rock_tower linq harrahs_1 harrahs_2 horseshoe westgate',wall=0xe6e1d8,glass=0x3f5562,bay=3.9,fw=.72,fh=.55,metal=.35)
for q,f in dict(mgm_grand=.5,mgm_grand_steps=.5,mgm_grand_west=.5,excalibur_north_tower=.16,excalibur_south_tower=.16,bellagio=.3,bellagio_cupola=.35,caesars_palace=.4,caesars_augustus=.4,caesars_octavius=.4,venetian=.25,palazzo=.25,paris=.3,nyny_empire=.25,nyny_chrysler=.25,nyny_1=.2,nyny_2=.2,nyny_3=.2,nyny_4=.2,nyny_5=.2,nyny_6=.2,nyny_7=.2,mandalay_tower=.1,w_tower=.1,flamingo_1=.3,flamingo_2=.3,resorts_world=.3,treasure_island=.2).items(): s[q]['flood']=f
json.dump(s,open('skins.json','w'))
