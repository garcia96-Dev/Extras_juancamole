import React, { useState, useEffect } from 'react';
import { Text, View, StyleSheet, TextInput, TouchableOpacity, Image, SafeAreaView, ScrollView, Alert, Share } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function App() {
  const [horas, setHoras] = useState('');
  const [tipoHora, setTipoHora] = useState('DIURNA');
  const [lista, setLista] = useState([]);
  const [mostrarAjustes, setMostrarAjustes] = useState(false);
  const [verEstadisticas, setVerEstadisticas] = useState(false);
  
  // ESTADOS PARA LA FECHA
  const [fechaRegistro, setFechaRegistro] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  // --- CONFIGURACIÓN DINÁMICA ---
  const [salarioMinimo, setSalarioMinimo] = useState('1750905');
  const [jornadaSemanal, setJornadaSemanal] = useState('44');

  const horasMes = (parseFloat(jornadaSemanal) / 6) * 30;
  const valorHoraOrd = parseFloat(salarioMinimo) / (horasMes || 1);

  const VALORES = {
    DIURNA: { nombre: 'Extra Diurna', recargo: 1.25, color: '#8cc63f' },
    NOCTURNA: { nombre: 'Extra Nocturna', recargo: 1.75, color: '#2c3e50' },
    RECARGO_NOCT: { nombre: 'Recargo Nocturno', recargo: 0.35, color: '#9b59b6' },
    DOM_DIURNA: { nombre: 'Dominical Diurna', recargo: 2.00, color: '#f7941d' },
    DOM_NOCTURNA: { nombre: 'Dominical Nocturna', recargo: 2.50, color: '#c0392b' },
  };

  useEffect(() => {
    const cargar = async () => {
      const h = await AsyncStorage.getItem('@historial_v5');
      if (h) setLista(JSON.parse(h));
    };
    cargar();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem('@historial_v5', JSON.stringify(lista));
  }, [lista]);

  const agregar = () => {
    const numHoras = parseFloat(horas);
    if (numHoras > 0) {
      const pagoCalculado = numHoras * valorHoraOrd * VALORES[tipoHora].recargo;
      setLista([{
        id: Date.now().toString(),
        tipo: VALORES[tipoHora].nombre,
        pago: pagoCalculado,
        cantidadHoras: numHoras,
        fecha: fechaRegistro.toLocaleDateString('es-CO'),
        color: VALORES[tipoHora].color
      }, ...lista]);
      setHoras('');
      setFechaRegistro(new Date()); // Resetea a hoy
    } else {
      Alert.alert("Atención", "Ingresa una cantidad válida de horas.");
    }
  };

  const eliminarRegistro = (id) => {
    Alert.alert(
      "Eliminar registro",
      "¿Estás seguro de que quieres borrar esta hora?",
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Eliminar", 
          style: "destructive", 
          onPress: () => {
            const nuevaLista = lista.filter(item => item.id !== id);
            setLista(nuevaLista);
          } 
        }
      ]
    );
  };

  const totalAcumulado = lista.reduce((s, i) => s + (i.pago || 0), 0);

  const stats = Object.keys(VALORES).map(key => {
    const filtrados = lista.filter(item => item.tipo === VALORES[key].nombre);
    const dinero = filtrados.reduce((s, i) => s + (i.pago || 0), 0);
    const horasT = filtrados.reduce((s, i) => s + (parseFloat(i.cantidadHoras) || 0), 0);
    return { ...VALORES[key], dinero, horasT };
  });

  const compartirResumen = async () => {
    let mensaje = `🥑 *Resumen Juancamole*\nTotal: $${totalAcumulado.toLocaleString('es-CO')}\n\n`;
    stats.forEach(s => {
      if(s.horasT > 0) mensaje += `• ${s.nombre}: ${s.horasT} hrs ($${s.dinero.toLocaleString('es-CO')})\n`;
    });
    await Share.share({ message: mensaje });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBtns}>
        <TouchableOpacity onPress={() => setVerEstadisticas(!verEstadisticas)} style={styles.iconButton}>
          <MaterialIcons name={verEstadisticas ? "list-alt" : "bar-chart"} size={28} color="#4b7911" />
          <Text style={styles.iconLabel}>{verEstadisticas ? "Lista" : "Stats"}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={compartirResumen} style={styles.iconButton}>
          <MaterialIcons name="share" size={28} color="#4b7911" />
          <Text style={styles.iconLabel}>Exportar</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setMostrarAjustes(!mostrarAjustes)} style={styles.iconButton}>
          <MaterialIcons name={mostrarAjustes ? "close" : "settings"} size={28} color="#4b7911" />
          <Text style={styles.iconLabel}>{mostrarAjustes ? "Cerrar" : "Ajustes"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView>
        <Image source={require('./juancamole.png')} style={styles.logo} resizeMode="contain" />

        {mostrarAjustes && (
          <View style={styles.panelAjustes}>
            <Text style={styles.label}>Salario Mínimo:</Text>
            <TextInput style={styles.inputSmall} keyboardType="numeric" value={salarioMinimo} onChangeText={setSalarioMinimo} />
            <Text style={styles.label}>Jornada Semanal (Hrs):</Text>
            <TextInput style={styles.inputSmall} keyboardType="numeric" value={jornadaSemanal} onChangeText={setJornadaSemanal} />
            <TouchableOpacity onPress={() => setLista([])} style={styles.btnBorrar}>
              <Text style={{color: 'white', fontWeight: 'bold'}}>RESETEAR TODO EL MES</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.cardTotal}>
          <Text style={{color: 'white'}}>Total Acumulado:</Text>
          <Text style={styles.monto}>${totalAcumulado.toLocaleString('es-CO', {maximumFractionDigits:0})}</Text>
        </View>

        {verEstadisticas ? (
          <View style={styles.statsContainer}>
            <Text style={styles.subtitulo}>Análisis del Mes</Text>
            {stats.map(s => (
              <View key={s.nombre} style={{marginBottom: 15}}>
                <View style={{flexDirection:'row', justifyContent:'space-between'}}>
                  <Text style={{fontSize:12}}>{s.nombre} ({s.horasT}h)</Text>
                  <Text style={{fontWeight:'bold'}}>${s.dinero.toLocaleString('es-CO')}</Text>
                </View>
                <View style={styles.barBackground}>
                  <View style={[styles.barFill, {backgroundColor: s.color, width: totalAcumulado > 0 ? `${(s.dinero/totalAcumulado)*100}%` : '0%'}]} />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <>
            <View style={styles.selector}>
              {Object.keys(VALORES).map(k => (
                <TouchableOpacity key={k} onPress={() => setTipoHora(k)} style={[styles.chip, tipoHora === k && {backgroundColor: VALORES[k].color}]}>
                  <Text style={[styles.chipText, tipoHora === k && {color: 'white'}]}>{VALORES[k].nombre}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#4b7911', marginBottom: 5 }}>Fecha del registro:</Text>
            <TouchableOpacity 
              style={[styles.input, {padding: 12}]} 
              onPress={() => setShowPicker(true)}
            >
              <Text style={{textAlign: 'center', fontSize: 16}}>
                {fechaRegistro.toLocaleDateString('es-CO')}
              </Text>
            </TouchableOpacity>

            {showPicker && (
              <DateTimePicker
                value={fechaRegistro}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowPicker(false);
                  if (selectedDate) setFechaRegistro(selectedDate);
                }}
              />
            )}

            <TextInput 
              style={styles.input} 
              placeholder="¿Cuántas horas?" 
              keyboardType="numeric" 
              value={horas} 
              onChangeText={setHoras} 
            />

            <TouchableOpacity style={[styles.btnGuardar, {backgroundColor: VALORES[tipoHora].color}]} onPress={agregar}>
              <Text style={styles.btnText}>GUARDAR REGISTRO</Text>
            </TouchableOpacity>
            
            {lista.map(item => (
              <View key={item.id} style={[styles.item, { borderLeftColor: item.color }]}>
                <View style={{flex: 1}}>
                  <Text style={{fontWeight:'bold'}}>{item.tipo}</Text>
                  <Text style={{fontSize:10, color:'gray'}}>{item.fecha} - {item.cantidadHoras}h</Text>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <Text style={{fontWeight:'bold', color: item.color, marginRight: 10}}>
                    +${item.pago.toLocaleString('es-CO', {maximumFractionDigits:0})}
                  </Text>
                  <TouchableOpacity onPress={() => eliminarRegistro(item.id)}>
                    <MaterialIcons name="delete-outline" size={24} color="#c0392b" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fdfef9', paddingTop: 40 },
  headerBtns: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  iconButton: { alignItems: 'center', width: 70 },
  iconLabel: { fontSize: 9, fontWeight: 'bold', color: '#4b7911', marginTop: 2 },
  logo: { width: '100%', height: 60, marginBottom: 15 },
  panelAjustes: { backgroundColor: '#eee', padding: 15, borderRadius: 10, marginBottom: 15 },
  label: { fontSize: 10, fontWeight: 'bold' },
  inputSmall: { backgroundColor: 'white', padding: 8, borderRadius: 5, marginBottom: 10, borderWidth: 1, borderColor: '#ccc' },
  btnBorrar: { backgroundColor: '#c0392b', padding: 10, borderRadius: 5, alignItems: 'center' },
  cardTotal: { backgroundColor: '#4b7911', padding: 20, borderRadius: 15, marginBottom: 20, alignItems: 'center' },
  monto: { color: 'white', fontSize: 32, fontWeight: 'bold' },
  selector: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  chip: { padding: 8, backgroundColor: 'white', borderRadius: 20, marginRight: 5, marginBottom: 8, borderWidth: 1, borderColor: '#ddd' },
  chipText: { fontSize: 10, fontWeight: 'bold' },
  input: { backgroundColor: 'white', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#ddd', textAlign: 'center', fontSize: 20 },
  btnGuardar: { padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 20 },
  btnText: { color: 'white', fontWeight: 'bold' },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white', padding: 12, borderRadius: 8, marginBottom: 8, borderLeftWidth: 5, elevation: 2 },
  statsContainer: { backgroundColor: 'white', padding: 20, borderRadius: 15, elevation: 3 },
  subtitulo: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, color: '#4b7911', textAlign: 'center' },
  barBackground: { height: 8, backgroundColor: '#eee', borderRadius: 4, marginTop: 4 },
  barFill: { height: 8, borderRadius: 4 }
});