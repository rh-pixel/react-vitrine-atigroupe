// Images logiciels CAO
import revit from '../assets/formations/revit.png';
import autocad from '../assets/formations/autocad.png';
import inventor from '../assets/formations/inventor.png';
import dsmax from '../assets/formations/3dsmax.png';
import sketchup from '../assets/formations/sketshup.png';
import maya from '../assets/formations/maya.png';
import bim from '../assets/formations/bim.png';
import draftsight from '../assets/formations/draftsight.png';
import solidworks from '../assets/formations/solidworks.png';

export type IconKey =
  | 'maconnerie'
  | 'bois'
  | 'grosoeuvre'
  | 'plan'
  | 'beton'
  | 'enduits'
  | 'securite'
  | 'charpente'
  | 'carrelage';

export interface Tile {
  lbl: string;
  detail?: string;
  icon?: IconKey;
  img?: string;
}

export type DomainKey = 'batiment' | 'cao' | 'video' | 'photo';

export interface Domain {
  label: string;
  name: string;
  tiles: Tile[];
}

export const DOMAINS: Record<DomainKey, Domain> = {
  batiment: {
    label: 'BÂTIMENT',
    name: 'bâtiment',
    tiles: [
      { lbl: 'Maçonnerie', detail: 'TP Maçon · RNCP 35309', icon: 'maconnerie' },
      { lbl: 'Bois', detail: 'Construction bois', icon: 'bois' },
      { lbl: 'Gros œuvre', detail: 'Structure & murs', icon: 'grosoeuvre' },
      { lbl: 'Plan', detail: 'Lecture & traçage', icon: 'plan' },
      { lbl: 'Béton', detail: 'Coffrage & coulage', icon: 'beton' },
      { lbl: 'Enduits', detail: 'Finitions & ravalement', icon: 'enduits' },
      { lbl: 'Sécurité', detail: 'PPE & habilitations', icon: 'securite' },
      { lbl: 'Charpente', detail: 'Traditionnelle & ind.', icon: 'charpente' },
      { lbl: 'Carrelage', detail: 'Pose & finitions', icon: 'carrelage' },
    ],
  },
  cao: {
    label: 'CAO',
    name: 'logiciels CAO',
    tiles: [
      { lbl: 'Revit', img: revit },
      { lbl: 'AutoCAD', img: autocad },
      { lbl: 'Inventor', img: inventor },
      { lbl: '3DS Max', img: dsmax },
      { lbl: 'SketchUp', img: sketchup },
      { lbl: 'Maya', img: maya },
      { lbl: 'BIM', img: bim },
      { lbl: 'Draftsight', img: draftsight },
      { lbl: 'SolidWorks', img: solidworks },
    ],
  },
  video: {
    label: 'VIDÉO',
    name: 'vidéo',
    tiles: [
      { lbl: 'GEIQ', detail: 'Témoignage partenaire', icon: 'plan' },
      { lbl: 'France Travail', detail: 'POEC Étude de prix', icon: 'plan' },
      { lbl: 'Constructys', detail: 'Plan de formation', icon: 'plan' },
      { lbl: 'POEC', detail: 'Étude de prix', icon: 'plan' },
      { lbl: 'Soudure', detail: 'Atelier pratique', icon: 'plan' },
      { lbl: 'Ferme tropicale', detail: 'Visite terrain', icon: 'plan' },
      { lbl: 'POA', detail: 'Petite enfance', icon: 'plan' },
      { lbl: 'Mobilité', detail: 'Transport Jackie', icon: 'plan' },
      { lbl: 'OPCO EP', detail: 'Témoignage OPCO', icon: 'plan' },
    ],
  },
  photo: {
    label: 'PHOTO',
    name: 'photo',
    tiles: [
      { lbl: 'POEC · Formation', detail: 'Constructys', icon: 'plan' },
      { lbl: 'CNFTP · Promo 01', detail: 'Saint-Laurent', icon: 'plan' },
      { lbl: 'CNFTP · Promo 02', detail: 'Saint-Laurent', icon: 'plan' },
      { lbl: 'CNFTP · Promo 03', detail: 'Saint-Laurent', icon: 'plan' },
      { lbl: 'CFAI · Chantier-école', detail: 'Maroni', icon: 'plan' },
      { lbl: 'CFAI · Chantier-école', detail: 'Maroni', icon: 'plan' },
      { lbl: 'CFAI · Chantier-école', detail: 'Maroni', icon: 'plan' },
      { lbl: 'POEC · Évaluation finale', detail: 'Constructys', icon: 'plan' },
      { lbl: 'POA · OPCO EP', detail: 'Petite enfance', icon: 'plan' },
    ],
  },
};
