import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useLocalSearchParams } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Chat() {
  const { user, token } = useAuth();
  const params = useLocalSearchParams();
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    if (user && token) {
      loadConversations();
    }
  }, [user, token]);

  // Auto-open conversation if params provided
  useEffect(() => {
    if (params.userId && params.username) {
      setSelectedUser({
        from_user: params.userId as string,
        to_user: user?.email,
        username: params.username as string
      });
    }
  }, [params]);

  useEffect(() => {
    let interval: any;
    if (selectedUser && token) {
      loadMessages(selectedUser.from_user === user?.email ? selectedUser.to_user : selectedUser.from_user);
      interval = setInterval(() => {
        loadMessages(selectedUser.from_user === user?.email ? selectedUser.to_user : selectedUser.from_user);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [selectedUser]);

  const loadConversations = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setConversations(response.data);
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
  };

  const loadMessages = async (otherUserId: string) => {
    if (!token) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/chat/messages/${otherUserId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const sendMessage = async () => {
    if (!token || !newMessage.trim() || !selectedUser) return;
    
    const otherUserId = selectedUser.from_user === user?.email ? selectedUser.to_user : selectedUser.from_user;
    
    try {
      await axios.post(
        `${BACKEND_URL}/api/chat/send`,
        { to_user: otherUserId, message: newMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewMessage('');
      loadMessages(otherUserId);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  if (selectedUser) {
    const otherUsername = selectedUser.username || `User ${(selectedUser.from_user === user?.email ? selectedUser.to_user : selectedUser.from_user).slice(0, 8)}`;
    
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <LinearGradient colors={['#8A2BE2', '#4169E1']} style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedUser(null)}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>@{otherUsername}</Text>
          <View style={{width: 24}} />
        </LinearGradient>

        <ScrollView style={styles.messagesContainer}>
          {messages.map((msg, i) => (
            <View key={i} style={[styles.messageBubble, msg.from_user === user?.email && styles.myMessage]}>
              <Text style={styles.messageText}>{msg.message}</Text>
              <Text style={styles.messageTime}>{new Date(msg.timestamp).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}</Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput style={styles.messageInput} placeholder="Mesaj yaz..." value={newMessage} onChangeText={setNewMessage} placeholderTextColor="#999" />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
            <Ionicons name="send" size={24} color="#8A2BE2" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} style={styles.header}>
        <Text style={styles.headerTitle}>Chat</Text>
        <TouchableOpacity>
          <Ionicons name="create-outline" size={24} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.content}>
        {conversations.length > 0 ? (
          conversations.map((conv, i) => {
            const otherUser = conv.from_user === user?.email ? conv.to_user : conv.from_user;
            return (
              <TouchableOpacity key={i} style={styles.conversationItem} onPress={() => setSelectedUser(conv)}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={24} color="#8A2BE2" />
                </View>
                <View style={styles.conversationInfo}>
                  <Text style={styles.conversationUser}>User {otherUser.slice(0, 8)}</Text>
                  <Text style={styles.conversationMessage} numberOfLines={1}>{conv.message}</Text>
                </View>
                <Text style={styles.conversationTime}>{new Date(conv.timestamp).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}</Text>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="chatbubbles-outline" size={80} color="#8A2BE2" />
            <Text style={styles.placeholderText}>Henüz mesaj yok</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  content: { flex: 1 },
  conversationItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', marginHorizontal: 20, marginTop: 15, padding: 15, borderRadius: 12, gap: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
  conversationInfo: { flex: 1 },
  conversationUser: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 4 },
  conversationMessage: { fontSize: 14, color: '#666' },
  conversationTime: { fontSize: 12, color: '#999' },
  placeholder: { alignItems: 'center', paddingTop: 100 },
  placeholderText: { fontSize: 18, color: '#999', marginTop: 15 },
  messagesContainer: { flex: 1, padding: 15 },
  messageBubble: { backgroundColor: '#FFF', padding: 12, borderRadius: 15, marginBottom: 10, maxWidth: '75%', alignSelf: 'flex-start' },
  myMessage: { backgroundColor: '#8A2BE2', alignSelf: 'flex-end' },
  messageText: { fontSize: 15, color: '#333' },
  messageTime: { fontSize: 11, color: '#999', marginTop: 4 },
  inputContainer: { flexDirection: 'row', padding: 15, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#F0F0F0', gap: 10 },
  messageInput: { flex: 1, backgroundColor: '#F5F5F5', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, fontSize: 15 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
});