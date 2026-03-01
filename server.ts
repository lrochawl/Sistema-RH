import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database("database.sqlite");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    cpf TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    birth_date TEXT,
    hire_date TEXT,
    status TEXT DEFAULT 'Ativo', -- Ativo, Experiência, Desligado
    department_id INTEGER,
    position TEXT,
    salary REAL,
    bank_name TEXT,
    bank_agency TEXT,
    bank_account TEXT,
    education TEXT,
    profile_score INTEGER DEFAULT 0,
    FOREIGN KEY (department_id) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS timeline_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER,
    type TEXT NOT NULL, -- Admissão, Promoção, Treinamento, Avaliação, Férias, Advertência, Desligamento
    event_date TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    metadata TEXT, -- JSON string for extra data
    FOREIGN KEY (employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
  );

  CREATE TABLE IF NOT EXISTS employee_skills (
    employee_id INTEGER,
    skill_id INTEGER,
    level INTEGER, -- 1 to 5
    PRIMARY KEY (employee_id, skill_id),
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    FOREIGN KEY (skill_id) REFERENCES skills(id)
  );
`);

// Seed data if empty
const deptCount = db.prepare("SELECT COUNT(*) as count FROM departments").get() as { count: number };
if (deptCount.count === 0) {
  const insertDept = db.prepare("INSERT INTO departments (name) VALUES (?)");
  ["TI", "RH", "Financeiro", "Vendas", "Operações"].forEach(d => insertDept.run(d));

  const insertEmp = db.prepare(`
    INSERT INTO employees (name, cpf, email, phone, birth_date, hire_date, status, department_id, position, salary)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertEmp.run("João Silva", "123.456.789-00", "joao@empresa.com", "(11) 98888-7777", "1990-05-15", "2023-01-10", "Ativo", 1, "Desenvolvedor Senior", 8500);
  insertEmp.run("Maria Oliveira", "987.654.321-11", "maria@empresa.com", "(11) 97777-6666", "1992-08-22", "2024-01-15", "Experiência", 2, "Analista de RH", 4500);

  const insertEvent = db.prepare(`
    INSERT INTO timeline_events (employee_id, type, event_date, title, description)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertEvent.run(1, "Admissão", "2023-01-10", "Início na Empresa", "Contratado como Desenvolvedor Pleno");
  insertEvent.run(1, "Promoção", "2024-02-01", "Promoção para Senior", "Aumento salarial e novas responsabilidades");
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Routes
  app.get("/api/dashboard/stats", (req, res) => {
    const total = db.prepare("SELECT COUNT(*) as count FROM employees").get() as { count: number };
    const probation = db.prepare("SELECT COUNT(*) as count FROM employees WHERE status = 'Experiência'").get() as { count: number };
    const active = db.prepare("SELECT COUNT(*) as count FROM employees WHERE status = 'Ativo'").get() as { count: number };
    
    // Simple logic for birthdays this month
    const currentMonth = new Date().toISOString().slice(5, 7);
    const birthdays = db.prepare("SELECT COUNT(*) as count FROM employees WHERE strftime('%m', birth_date) = ?").get(currentMonth) as { count: number };

    res.json({
      totalEmployees: total.count,
      probationCount: probation.count,
      activeCount: active.count,
      birthdaysThisMonth: birthdays.count,
      upcomingVacations: 3 // Mock for now
    });
  });

  app.get("/api/employees", (req, res) => {
    const { search, department, status } = req.query;
    let query = `
      SELECT e.*, d.name as department_name 
      FROM employees e 
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (search) {
      query += " AND (e.name LIKE ? OR e.cpf LIKE ? OR e.position LIKE ?)";
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (department) {
      query += " AND e.department_id = ?";
      params.push(department);
    }
    if (status) {
      query += " AND e.status = ?";
      params.push(status);
    }

    const employees = db.prepare(query).all(...params);
    res.json(employees);
  });

  app.get("/api/employees/:id", (req, res) => {
    const employee = db.prepare(`
      SELECT e.*, d.name as department_name 
      FROM employees e 
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE e.id = ?
    `).get(req.params.id);
    
    if (!employee) return res.status(404).json({ error: "Employee not found" });

    const timeline = db.prepare("SELECT * FROM timeline_events WHERE employee_id = ? ORDER BY event_date DESC").all(req.params.id);
    const skills = db.prepare(`
      SELECT s.name, es.level 
      FROM employee_skills es 
      JOIN skills s ON es.skill_id = s.id 
      WHERE es.employee_id = ?
    `).all(req.params.id);

    res.json({ ...employee as object, timeline, skills });
  });

  app.post("/api/employees", (req, res) => {
    const { name, cpf, email, position, department_id, hire_date, salary, status } = req.body;
    const info = db.prepare(`
      INSERT INTO employees (name, cpf, email, position, department_id, hire_date, salary, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, cpf, email, position, department_id, hire_date, salary, status || 'Ativo');
    
    // Add admission event
    db.prepare(`
      INSERT INTO timeline_events (employee_id, type, event_date, title, description)
      VALUES (?, 'Admissão', ?, 'Admissão', 'Início das atividades na empresa')
    `).run(info.lastInsertRowid, hire_date);

    res.json({ id: info.lastInsertRowid });
  });

  app.get("/api/departments", (req, res) => {
    const depts = db.prepare("SELECT * FROM departments").all();
    res.json(depts);
  });

  app.post("/api/ai/insights", async (req, res) => {
    try {
      const { name, position, department_name, skills, timeline } = req.body;
      const prompt = `Analise o colaborador ${name}, cargo ${position} no departamento ${department_name}. 
      Habilidades: ${JSON.stringify(skills)}. 
      Histórico: ${JSON.stringify(timeline)}.
      Forneça 3 insights estratégicos curtos em português sobre desenvolvimento ou retenção. 
      Retorne apenas um array JSON de strings ["insight1", "insight2", "insight3"].`;

      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });
      
      res.json(JSON.parse(response.text || "[]"));
    } catch (error) {
      console.error(error);
      res.json(["Considere treinamentos técnicos adicionais.", "Ótimo engajamento com a cultura da empresa.", "Potencial para assumir novas responsabilidades."]);
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
