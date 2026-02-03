import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import * as Animatable from 'react-native-animatable';

export default function Wallet() {
  const { user } = useAuth();
  const [balance, setBalance] = useState(152); // Total balance
  const [earnedBalance, setEarnedBalance] = useState(0); // From ads
  const [donatedBalance, setDonatedBalance] = useState(0); // From donations
  const [isAdRunning, setIsAdRunning] = useState(false);
  const [adTimer, setAdTimer] = useState(0);
  const [donations, setDonations] = useState([
    { username: 'testuser', amount: 50, date: '2026-02-03' },
    { username: 'john_doe', amount: 25, date: '2026-02-02' },
  ]);

  useEffect(() => {
    let interval: any;
    if (isAdRunning && adTimer > 0) {
      interval = setInterval(() => {
        setAdTimer(prev => {
          if (prev <= 1) {
            finishAdSession();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isAdRunning, adTimer]);

  const startAdSession = () => {
    setIsAdRunning(true);
    setAdTimer(3600); // 1 hour = 3600 seconds
    Alert.alert('Ad Session Started', 'Watch ads for 1 hour to earn money!');
  };

  const finishAdSession = () => {
    // Simulated ad earnings: $10 per hour
    const totalEarnings = 10;
    const userShare = totalEarnings * 0.5; // 50% to user
    const adminShare = totalEarnings * 0.5; // 50% to admin
    
    setEarnedBalance(prev => prev + userShare);
    setBalance(prev => prev + userShare);
    setIsAdRunning(false);
    
    Alert.alert(
      'Ad Session Complete!',
      `You earned: $${userShare.toFixed(2)}\nAdmin earned: $${adminShare.toFixed(2)}`
    );
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Wallet</Text>
        <TouchableOpacity style={styles.settingsButton}>
          <Ionicons name="settings-outline" size={24} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.content}>
        {/* Ad Timer Card */}
        <Animatable.View animation="fadeInDown" style={styles.timerCard}>
          <LinearGradient
            colors={['#667eea', '#764ba2', '#f093fb']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.timerGradient}
          >
            <View style={styles.timerCircle}>
              <Text style={styles.timerLabel}>
                {isAdRunning ? 'RUNNING' : 'START'}
              </Text>
              <Text style={styles.timerText}>
                {isAdRunning ? formatTime(adTimer) : '00:00:00'}
              </Text>
            </View>
            
            {!isAdRunning && (
              <TouchableOpacity style={styles.startButton} onPress={startAdSession}>
                <Text style={styles.startButtonText}>Start Earning</Text>
              </TouchableOpacity>
            )}
          </LinearGradient>
        </Animatable.View>

        {/* Balance Card */}
        <Animatable.View animation="fadeInUp" delay={200} style={styles.balanceCard}>
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.balanceGradient}
          >
            <View style={styles.balanceRow}>
              <Ionicons name="wallet" size={30} color="#FFF" />
              <View style={styles.balanceInfo}>
                <Text style={styles.balanceLabel}>Balance</Text>
                <Text style={styles.balanceAmount}>${balance}</Text>
              </View>
            </View>
          </LinearGradient>
        </Animatable.View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <Animatable.View animation="bounceIn" delay={400}>
            <TouchableOpacity style={styles.actionButton}>
              <LinearGradient
                colors={['#667eea', '#764ba2']}
                style={styles.actionGradient}
              >
                <Ionicons name="shield-checkmark" size={28} color="#FFF" />
              </LinearGradient>
              <Text style={styles.actionText}>Finish KYC</Text>
            </TouchableOpacity>
          </Animatable.View>

          <Animatable.View animation="bounceIn" delay={600}>
            <TouchableOpacity style={styles.actionButton}>
              <LinearGradient
                colors={['#00C853', '#00E676']}
                style={styles.actionGradient}
              >
                <Ionicons name="arrow-up" size={28} color="#FFF" />
              </LinearGradient>
              <Text style={styles.actionText}>Send</Text>
            </TouchableOpacity>
          </Animatable.View>

          <Animatable.View animation="bounceIn" delay={800}>
            <TouchableOpacity style={styles.actionButton}>
              <LinearGradient
                colors={['#2196F3', '#64B5F6']}
                style={styles.actionGradient}
              >
                <Ionicons name="arrow-down" size={28} color="#FFF" />
              </LinearGradient>
              <Text style={styles.actionText}>Receive</Text>
            </TouchableOpacity>
          </Animatable.View>
        </View>

        {/* Earnings Breakdown */}
        <Animatable.View animation="fadeIn" delay={1000} style={styles.earningsCard}>
          <Text style={styles.sectionTitle}>Earnings Breakdown</Text>
          
          <View style={styles.earningRow}>
            <View style={styles.earningIcon}>
              <Ionicons name="play-circle" size={24} color="#667eea" />
            </View>
            <View style={styles.earningInfo}>
              <Text style={styles.earningLabel}>Ad Revenue</Text>
              <Text style={styles.earningSubtext}>50% of total ad earnings</Text>
            </View>
            <Text style={styles.earningAmount}>${earnedBalance.toFixed(2)}</Text>
          </View>

          <View style={styles.earningRow}>
            <View style={styles.earningIcon}>
              <Ionicons name="heart" size={24} color="#FF3B30" />
            </View>
            <View style={styles.earningInfo}>
              <Text style={styles.earningLabel}>Donations</Text>
              <Text style={styles.earningSubtext}>From your stories</Text>
            </View>
            <Text style={styles.earningAmount}>${donatedBalance.toFixed(2)}</Text>
          </View>
        </Animatable.View>

        {/* Donation History */}
        <Animatable.View animation="fadeIn" delay={1200} style={styles.donationsCard}>
          <Text style={styles.sectionTitle}>Recent Donations</Text>
          
          {donations.map((donation, index) => (
            <View key={index} style={styles.donationItem}>
              <View style={styles.donationAvatar}>
                <Ionicons name="person" size={20} color="#667eea" />
              </View>
              <View style={styles.donationInfo}>
                <Text style={styles.donationUser}>@{donation.username}</Text>
                <Text style={styles.donationDate}>{donation.date}</Text>
              </View>
              <Text style={styles.donationAmount}>+${donation.amount}</Text>
            </View>
          ))}
        </Animatable.View>

        {/* Info Note */}
        <View style={styles.infoNote}>
          <Ionicons name="information-circle-outline" size={20} color="#666" />
          <Text style={styles.infoText}>
            Ad revenue is split 50/50 between you and admin
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  settingsButton: { padding: 8 },
  content: { flex: 1 },
  
  timerCard: { margin: 20, borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 8 },
  timerGradient: { padding: 30, alignItems: 'center' },
  timerCircle: { width: 200, height: 200, borderRadius: 100, borderWidth: 4, borderColor: '#FFF', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  timerLabel: { fontSize: 18, color: '#FFF', fontWeight: 'bold', marginBottom: 10 },
  timerText: { fontSize: 32, color: '#FFF', fontWeight: 'bold' },
  startButton: { backgroundColor: '#FFF', paddingHorizontal: 40, paddingVertical: 15, borderRadius: 30 },
  startButtonText: { color: '#667eea', fontSize: 18, fontWeight: 'bold' },
  
  balanceCard: { marginHorizontal: 20, marginBottom: 20, borderRadius: 15, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  balanceGradient: { padding: 25 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  balanceInfo: { flex: 1 },
  balanceLabel: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 5 },
  balanceAmount: { fontSize: 36, fontWeight: 'bold', color: '#FFF' },
  
  actionsContainer: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 20, marginBottom: 25 },
  actionButton: { alignItems: 'center', gap: 10 },
  actionGradient: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  actionText: { fontSize: 13, color: '#333', fontWeight: '600' },
  
  earningsCard: { backgroundColor: '#FFF', marginHorizontal: 20, marginBottom: 20, borderRadius: 15, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  earningRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  earningIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  earningInfo: { flex: 1 },
  earningLabel: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 3 },
  earningSubtext: { fontSize: 12, color: '#999' },
  earningAmount: { fontSize: 18, fontWeight: 'bold', color: '#00C853' },
  
  donationsCard: { backgroundColor: '#FFF', marginHorizontal: 20, marginBottom: 20, borderRadius: 15, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  donationItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  donationAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  donationInfo: { flex: 1 },
  donationUser: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 3 },
  donationDate: { fontSize: 12, color: '#999' },
  donationAmount: { fontSize: 16, fontWeight: 'bold', color: '#00C853' },
  
  infoNote: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginBottom: 40, padding: 15, backgroundColor: '#FFF', borderRadius: 10 },
  infoText: { flex: 1, fontSize: 13, color: '#666', lineHeight: 18 },
});
