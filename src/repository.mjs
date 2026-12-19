export class Records {
    constructor(db, account) {
        this.db = db;
        this.account = account;
    }

    async list(category, limit = 500) {
        const query = this.db.prepare(
            "SELECT id,data,created_at,updated_at FROM records WHERE account_id=? AND category=? ORDER BY id DESC LIMIT ?"
        );
        const { results } = await query.bind(this.account, category, limit).all();
        return results.map(({ data, ...metadata }) => ({ ...JSON.parse(data), ...metadata }));
    }

    async get(category, id) {
        const row = await this.db.prepare(
            "SELECT id,data,created_at,updated_at FROM records WHERE account_id=? AND category=? AND id=?"
        ).bind(this.account, category, id).first();
        if (!row) throw new Error("Record not found.");
        return { ...JSON.parse(row.data), id: row.id, created_at: row.created_at, updated_at: row.updated_at };
    }

    async insert(category, data) {
        const result = await this.db.prepare(
            "INSERT INTO records(account_id,category,data) VALUES(?,?,?) RETURNING id"
        ).bind(this.account, category, JSON.stringify(data)).first();
        return this.get(category, result.id);
    }

    async update(category, id, changes) {
        const current = await this.get(category, id);
        delete current.id; delete current.created_at; delete current.updated_at;
        await this.db.prepare(
            "UPDATE records SET data=?,updated_at=CURRENT_TIMESTAMP WHERE account_id=? AND category=? AND id=?"
        ).bind(JSON.stringify({ ...current, ...changes }), this.account, category, id).run();
        return this.get(category, id);
    }

    async count(category) {
        const row = await this.db.prepare(
            "SELECT COUNT(*) AS total FROM records WHERE account_id=? AND category=?"
        ).bind(this.account, category).first();
        return row.total;
    }

    async log(action, detail) {
        return this.insert("activity-log", { action, detail: String(detail).slice(0, 500) });
    }
}
