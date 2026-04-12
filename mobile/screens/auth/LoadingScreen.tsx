import { StyleSheet } from 'react-native';
import { ActivityIndicator } from 'react-native-paper';
import { View } from '../../components/Themed';
import { useAppTheme } from '../../custom-theme';

export default function LoadingScreen() {
  const theme = useAppTheme();
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30
  }
});
