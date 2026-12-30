import React, { useEffect, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Leaf } from 'lucide-react-native';
import { useApp } from '../../context/AppContext';

export function WelcomeBack() {
  const { profile, isHydrated } = useApp();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!isHydrated || !profile.onboardingCompleted) return;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') setVisible(true);
    });
    return () => sub.remove();
  }, [isHydrated, profile.onboardingCompleted]);
  useEffect(() => {
    if (!visible || !isHydrated || !profile.onboardingCompleted) return;
    const timer = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(timer);
  }, [visible, isHydrated, profile.onboardingCompleted]);
  const rw = profile.language === 'rw';
  const fr = profile.language === 'fr';
  return <Modal visible={visible && isHydrated && profile.onboardingCompleted} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
    <Pressable style={styles.backdrop} onPress={() => setVisible(false)} accessibilityRole="button">
      <LinearGradient colors={['#164b32', '#318353', '#85b84b']} style={styles.panel}>
        <View style={styles.icon}><Leaf color="#17492e" size={38} /></View>
        <Text style={styles.brand}>MUHINZIALERT</Text>
        <Text style={styles.title}>{rw ? 'Murakaza neza' : fr ? ' Bon retour' : 'Welcome back'}</Text>
        <Text style={styles.sub}>{profile.district} · {rw ? 'Ubuhinzi bwawe' : fr ? 'Votre ferme' : 'Your farm'}</Text>
      </LinearGradient>
    </Pressable>
  </Modal>;
}
const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#102a20a8', justifyContent: 'center', padding: 28 },
  panel: { borderRadius: 30, padding: 34, alignItems: 'center', gap: 10 },
  icon: { backgroundColor: '#e8f5ce', borderRadius: 22, padding: 16, marginBottom: 8 },
  brand: { color: '#d6efbd', fontSize: 12, fontWeight: '800', letterSpacing: 3 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800' },
  sub: { color: '#e5f3db', fontSize: 16 },
});
