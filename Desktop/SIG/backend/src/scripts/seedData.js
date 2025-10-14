const pool = require('../config/database');

// Datos de ejemplo de consultorios pediátricos en Bogotá
// Coordenadas aproximadas de diferentes localidades de Bogotá
const sampleClinics = [
    {
        nombre: "Centro Pediátrico Usaquén",
        direccion: "Calle 116 #15-45",
        localidad: "Usaquén",
        telefono: "601-2345678",
        email: "info@pediatricousaquen.com",
        horario: "Lunes a Viernes: 8:00 AM - 6:00 PM, Sábados: 9:00 AM - 1:00 PM",
        servicios: ["Consulta general", "Vacunación", "Control de crecimiento", "Urgencias"],
        lat: 4.6975,
        lng: -74.0310
    },
    {
        nombre: "Clínica Infantil Chapinero",
        direccion: "Carrera 7 #63-25",
        localidad: "Chapinero",
        telefono: "601-3456789",
        email: "contacto@infantilchapinero.com",
        horario: "Lunes a Sábado: 7:00 AM - 7:00 PM",
        servicios: ["Pediatría", "Nutrición infantil", "Psicología infantil", "Terapia respiratoria"],
        lat: 4.6533,
        lng: -74.0621
    },
    {
        nombre: "Consultorio Pediátrico Santa Fe",
        direccion: "Carrera 4 #26-10",
        localidad: "Santa Fe",
        telefono: "601-4567890",
        email: "info@pediatricosantafe.com",
        horario: "Lunes a Viernes: 8:00 AM - 5:00 PM",
        servicios: ["Consulta general", "Vacunación", "Urgencias"],
        lat: 4.6097,
        lng: -74.0817
    },
    {
        nombre: "Centro Médico Pediátrico Suba",
        direccion: "Calle 145 #91-19",
        localidad: "Suba",
        telefono: "601-5678901",
        email: "atencion@pediatricosuba.com",
        horario: "Lunes a Viernes: 7:00 AM - 8:00 PM, Sábados: 8:00 AM - 2:00 PM",
        servicios: ["Pediatría general", "Especialidades", "Laboratorio", "Vacunación", "Urgencias 24h"],
        lat: 4.7479,
        lng: -74.0905
    },
    {
        nombre: "Clínica Pediátrica Engativá",
        direccion: "Transversal 86 #72A-35",
        localidad: "Engativá",
        telefono: "601-6789012",
        email: "info@clinicaengativa.com",
        horario: "Lunes a Viernes: 8:00 AM - 6:00 PM",
        servicios: ["Consulta pediátrica", "Vacunación", "Control de niño sano"],
        lat: 4.7110,
        lng: -74.1131
    },
    {
        nombre: "Consultorio Infantil Fontibón",
        direccion: "Calle 17 #100-50",
        localidad: "Fontibón",
        telefono: "601-7890123",
        email: "contacto@infantilfontibon.com",
        horario: "Lunes a Viernes: 8:00 AM - 5:00 PM, Sábados: 9:00 AM - 12:00 PM",
        servicios: ["Pediatría", "Nutrición", "Vacunación"],
        lat: 4.6823,
        lng: -74.1437
    },
    {
        nombre: "Centro Pediátrico Kennedy",
        direccion: "Carrera 78K #41A-05 Sur",
        localidad: "Kennedy",
        telefono: "601-8901234",
        email: "info@pediatricokennedy.com",
        horario: "Lunes a Sábado: 7:00 AM - 7:00 PM",
        servicios: ["Consulta general", "Especialidades", "Urgencias", "Vacunación"],
        lat: 4.6280,
        lng: -74.1549
    },
    {
        nombre: "Clínica Infantil Bosa",
        direccion: "Calle 57R Sur #72D-15",
        localidad: "Bosa",
        telefono: "601-9012345",
        email: "atencion@infantilbosa.com",
        horario: "Lunes a Viernes: 8:00 AM - 6:00 PM",
        servicios: ["Pediatría general", "Vacunación", "Control de crecimiento"],
        lat: 4.6186,
        lng: -74.1910
    },
    {
        nombre: "Centro Médico Pediátrico Ciudad Bolívar",
        direccion: "Carrera 24 #63-55 Sur",
        localidad: "Ciudad Bolívar",
        telefono: "601-0123456",
        email: "info@pediatricobolivar.com",
        horario: "Lunes a Viernes: 7:00 AM - 6:00 PM, Sábados: 8:00 AM - 1:00 PM",
        servicios: ["Consulta pediátrica", "Vacunación", "Urgencias", "Programas sociales"],
        lat: 4.5781,
        lng: -74.1754
    },
    {
        nombre: "Consultorio Pediátrico Teusaquillo",
        direccion: "Carrera 27 #39-45",
        localidad: "Teusaquillo",
        telefono: "601-1234567",
        email: "contacto@pediatricoteusaquillo.com",
        horario: "Lunes a Viernes: 8:00 AM - 6:00 PM",
        servicios: ["Pediatría", "Nutrición infantil", "Vacunación"],
        lat: 4.6394,
        lng: -74.0859
    },
    {
        nombre: "Clínica Pediátrica Los Mártires",
        direccion: "Calle 13 #23-15",
        localidad: "Los Mártires",
        telefono: "601-2345679",
        email: "info@pediatricomartires.com",
        horario: "Lunes a Sábado: 8:00 AM - 5:00 PM",
        servicios: ["Consulta general", "Vacunación", "Urgencias"],
        lat: 4.6030,
        lng: -74.0935
    },
    {
        nombre: "Centro Infantil Antonio Nariño",
        direccion: "Carrera 24 #8-50 Sur",
        localidad: "Antonio Nariño",
        telefono: "601-3456780",
        email: "atencion@infantilnarino.com",
        horario: "Lunes a Viernes: 8:00 AM - 6:00 PM",
        servicios: ["Pediatría general", "Control de niño sano", "Vacunación"],
        lat: 4.5882,
        lng: -74.0991
    },
    {
        nombre: "Consultorio Pediátrico Puente Aranda",
        direccion: "Calle 3 #40-25",
        localidad: "Puente Aranda",
        telefono: "601-4567891",
        email: "info@pediatricopuente.com",
        horario: "Lunes a Viernes: 7:00 AM - 7:00 PM, Sábados: 8:00 AM - 2:00 PM",
        servicios: ["Pediatría", "Urgencias", "Vacunación", "Laboratorio"],
        lat: 4.6167,
        lng: -74.1189
    },
    {
        nombre: "Clínica Infantil La Candelaria",
        direccion: "Carrera 6 #12-55",
        localidad: "La Candelaria",
        telefono: "601-5678902",
        email: "contacto@infantilcandelaria.com",
        horario: "Lunes a Viernes: 8:00 AM - 5:00 PM",
        servicios: ["Consulta pediátrica", "Vacunación"],
        lat: 4.5981,
        lng: -74.0760
    },
    {
        nombre: "Centro Pediátrico Rafael Uribe Uribe",
        direccion: "Carrera 24 #30-50 Sur",
        localidad: "Rafael Uribe Uribe",
        telefono: "601-6789013",
        email: "info@pediatricouribe.com",
        horario: "Lunes a Viernes: 8:00 AM - 6:00 PM, Sábados: 9:00 AM - 1:00 PM",
        servicios: ["Pediatría general", "Especialidades", "Vacunación", "Control de crecimiento"],
        lat: 4.5696,
        lng: -74.1144
    },
    {
        nombre: "Consultorio Infantil Barrios Unidos",
        direccion: "Calle 73 #52-35",
        localidad: "Barrios Unidos",
        telefono: "601-7890124",
        email: "atencion@infantilbarrios.com",
        horario: "Lunes a Viernes: 8:00 AM - 6:00 PM",
        servicios: ["Consulta general", "Vacunación", "Nutrición"],
        lat: 4.6712,
        lng: -74.0918
    },
    {
        nombre: "Clínica Pediátrica San Cristóbal",
        direccion: "Carrera 5 Este #1-55 Sur",
        localidad: "San Cristóbal",
        telefono: "601-8901235",
        email: "info@pediatricosancristobal.com",
        horario: "Lunes a Sábado: 7:00 AM - 6:00 PM",
        servicios: ["Pediatría", "Urgencias", "Vacunación", "Programas de salud"],
        lat: 4.5658,
        lng: -74.0790
    },
    {
        nombre: "Centro Médico Infantil Usme",
        direccion: "Carrera 13 #90-55 Sur",
        localidad: "Usme",
        telefono: "601-9012346",
        email: "contacto@infantilusme.com",
        horario: "Lunes a Viernes: 8:00 AM - 5:00 PM",
        servicios: ["Consulta pediátrica", "Vacunación", "Control de niño sano"],
        lat: 4.5208,
        lng: -74.1252
    },
    {
        nombre: "Consultorio Pediátrico Tunjuelito",
        direccion: "Calle 47B Sur #22-15",
        localidad: "Tunjuelito",
        telefono: "601-0123457",
        email: "info@pediatricotunjuelito.com",
        horario: "Lunes a Viernes: 8:00 AM - 6:00 PM, Sábados: 9:00 AM - 12:00 PM",
        servicios: ["Pediatría general", "Vacunación", "Urgencias"],
        lat: 4.5792,
        lng: -74.1302
    }
];

async function seedData() {
    const client = await pool.connect();

    try {
        console.log('🌱 Cargando datos de ejemplo...\n');

        // Limpiar datos existentes
        console.log('1. Limpiando datos existentes...');
        await client.query('DELETE FROM consultorios_pediatricos');
        console.log('   ✓ Datos anteriores eliminados\n');

        // Insertar datos de ejemplo
        console.log('2. Insertando consultorios pediátricos...');

        for (const clinic of sampleClinics) {
            await client.query(`
        INSERT INTO consultorios_pediatricos 
          (nombre, direccion, localidad, telefono, email, horario, servicios, geom)
        VALUES 
          ($1, $2, $3, $4, $5, $6, $7, ST_SetSRID(ST_MakePoint($8, $9), 4326))
      `, [
                clinic.nombre,
                clinic.direccion,
                clinic.localidad,
                clinic.telefono,
                clinic.email,
                clinic.horario,
                clinic.servicios,
                clinic.lng,
                clinic.lat
            ]);

            console.log(`   ✓ ${clinic.nombre} (${clinic.localidad})`);
        }

        // Verificar datos insertados
        const result = await client.query('SELECT COUNT(*) FROM consultorios_pediatricos');
        console.log(`\n✅ Se cargaron ${result.rows[0].count} consultorios exitosamente!\n`);

        // Mostrar estadísticas por localidad
        const stats = await client.query(`
      SELECT localidad, COUNT(*) as total
      FROM consultorios_pediatricos
      GROUP BY localidad
      ORDER BY total DESC
    `);

        console.log('📊 Distribución por localidad:');
        stats.rows.forEach(row => {
            console.log(`   - ${row.localidad}: ${row.total} consultorio(s)`);
        });
        console.log();

    } catch (error) {
        console.error('❌ Error al cargar datos:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Ejecutar si se llama directamente
if (require.main === module) {
    seedData()
        .then(() => process.exit(0))
        .catch(err => {
            console.error(err);
            process.exit(1);
        });
}

module.exports = seedData;

