import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AcademyContext = createContext(null);

const FALLBACK_INFO = {
  academyName: 'SEUNG TAEKWONDO ACADEMY',
  location: 'Chullimanoor, Nedumangad, Trivandrum, Kerala, India',
  logoUrl: '',
  about: {
    intro: 'SEUNG Taekwondo Academy in Chullimanoor, Nedumangad, Trivandrum, Kerala. Verified academy details are managed by the administrator.',
    mission: 'To cultivate discipline, respect, fitness, and steady martial arts progression.',
    vision: 'To build confident, respectful martial artists through structured training.',
    philosophy: 'Traditional Taekwondo values supported by safe, modern coaching methods.',
    values: ['Discipline', 'Strength', 'Respect', 'Confidence', 'Excellence'],
  },
  programs: [
    { slug: 'beginner', title: 'Beginner Taekwondo', description: 'Foundational stances, blocks, punches, kicks, and martial arts etiquette.', ageGroup: 'All ages' },
    { slug: 'intermediate', title: 'Intermediate Taekwondo', description: 'Combination techniques, intermediate forms (Poomsae), and controlled sparring.', ageGroup: 'Active students' },
    { slug: 'advanced', title: 'Advanced Taekwondo', description: 'Advanced Poomsae, stamina conditioning, and leadership development.', ageGroup: 'Senior belts' },
    { slug: 'kids', title: 'Kids Training', description: 'Age-appropriate martial arts building coordination, discipline, and confidence.', ageGroup: 'Children' },
    { slug: 'competition', title: 'Competition Training', description: 'Focused athletic preparation and sparring tactics for event participants.', ageGroup: 'Selected students' },
    { slug: 'fitness', title: 'Fitness & Self-Defence', description: 'Practical movement drills, flexibility, and strength conditioning.', ageGroup: 'Youth & Adults' },
  ],
  gallery: [],
  contactDetails: { phone: '', email: '', whatsapp: '', googleMapsLink: '', addressLine: 'Chullimanoor, Nedumangad, Trivandrum, Kerala, India', officeHours: '' },
  instructors: [],
  timetable: [],
  beltLevels: [],
};

export function AcademyProvider({ children }) {
  const [academy, setAcademy] = useState(FALLBACK_INFO);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    try {
      const res = await api.get('/public/academy');
      if (res.data?.data) setAcademy(res.data.data);
    } catch {
      // Keep honest fallback branding when backend is not running
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return <AcademyContext.Provider value={{ academy, loaded, reload }}>{children}</AcademyContext.Provider>;
}

export function useAcademy() { return useContext(AcademyContext); }
