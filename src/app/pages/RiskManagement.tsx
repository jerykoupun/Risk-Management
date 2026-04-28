import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '../components/ui/dialog';
import { Plus, Trash2, Edit } from 'lucide-react';
import { formatCurrency } from '../utils/riskCalculations';

export const RiskManagement: React.FC = () => {
  const {
    vulnerabilities,
    threats,
    controls,
    addVulnerability,
    updateVulnerability,
    deleteVulnerability,
    addThreat,
    updateThreat,
    deleteThreat,
    addControl,
    updateControl,
    deleteControl,
    addAuditLog,
  } = useData();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('vulnerabilities');

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Risk Management</h1>
        <p className="text-gray-600 mt-1">Manage vulnerabilities, threats, and controls</p>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="vulnerabilities">Vulnerabilities</TabsTrigger>
            <TabsTrigger value="threats">Threats</TabsTrigger>
            <TabsTrigger value="controls">Controls</TabsTrigger>
          </TabsList>

          {/* Vulnerabilities Tab */}
          <TabsContent value="vulnerabilities" className="mt-6">
            <VulnerabilitiesSection
              vulnerabilities={vulnerabilities}
              addVulnerability={addVulnerability}
              updateVulnerability={updateVulnerability}
              deleteVulnerability={deleteVulnerability}
              addAuditLog={addAuditLog}
              userName={user?.name || 'Admin'}
            />
          </TabsContent>

          {/* Threats Tab */}
          <TabsContent value="threats" className="mt-6">
            <ThreatsSection
              threats={threats}
              addThreat={addThreat}
              updateThreat={updateThreat}
              deleteThreat={deleteThreat}
              addAuditLog={addAuditLog}
              userName={user?.name || 'Admin'}
            />
          </TabsContent>

          {/* Controls Tab */}
          <TabsContent value="controls" className="mt-6">
            <ControlsSection
              controls={controls}
              addControl={addControl}
              updateControl={updateControl}
              deleteControl={deleteControl}
              addAuditLog={addAuditLog}
              userName={user?.name || 'Admin'}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

// Vulnerabilities Section Component
const VulnerabilitiesSection: React.FC<any> = ({
  vulnerabilities,
  addVulnerability,
  updateVulnerability,
  deleteVulnerability,
  addAuditLog,
  userName,
}) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateVulnerability(editingId, formData);
      addAuditLog(userName, `Updated vulnerability: ${formData.name}`);
    } else {
      addVulnerability(formData);
      addAuditLog(userName, `Added vulnerability: ${formData.name}`);
    }
    setFormData({ name: '', description: '' });
    setEditingId(null);
    setDialogOpen(false);
  };

  const handleEdit = (id: number) => {
    const item = vulnerabilities.find((v: any) => v.id === id);
    if (item) {
      setFormData({ name: item.name, description: item.description });
      setEditingId(id);
      setDialogOpen(true);
    }
  };

  const handleDelete = (id: number) => {
    const item = vulnerabilities.find((v: any) => v.id === id);
    if (item && confirm(`Delete "${item.name}"?`)) {
      deleteVulnerability(id);
      addAuditLog(userName, `Deleted vulnerability: ${item.name}`);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Vulnerabilities Library</h3>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                setFormData({ name: '', description: '' });
                setEditingId(null);
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Vulnerability
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit' : 'Add'} Vulnerability</DialogTitle>
              <DialogDescription className="sr-only">
                {editingId ? 'Form to edit a vulnerability.' : 'Form to add a new vulnerability.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="vuln-name">Name</Label>
                <Input
                  id="vuln-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="vuln-desc">Description</Label>
                <Textarea
                  id="vuln-desc"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {editingId ? 'Update' : 'Create'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {vulnerabilities.map((vuln: any) => (
          <div key={vuln.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">{vuln.name}</h4>
                <p className="text-sm text-gray-600 mt-1">{vuln.description}</p>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <button
                  onClick={() => handleEdit(vuln.id)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(vuln.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Threats Section Component
const ThreatsSection: React.FC<any> = ({ threats, addThreat, updateThreat, deleteThreat, addAuditLog, userName }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateThreat(editingId, formData);
      addAuditLog(userName, `Updated threat: ${formData.name}`);
    } else {
      addThreat(formData);
      addAuditLog(userName, `Added threat: ${formData.name}`);
    }
    setFormData({ name: '', description: '' });
    setEditingId(null);
    setDialogOpen(false);
  };

  const handleEdit = (id: number) => {
    const item = threats.find((t: any) => t.id === id);
    if (item) {
      setFormData({ name: item.name, description: item.description });
      setEditingId(id);
      setDialogOpen(true);
    }
  };

  const handleDelete = (id: number) => {
    const item = threats.find((t: any) => t.id === id);
    if (item && confirm(`Delete "${item.name}"?`)) {
      deleteThreat(id);
      addAuditLog(userName, `Deleted threat: ${item.name}`);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Threats Library</h3>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                setFormData({ name: '', description: '' });
                setEditingId(null);
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Threat
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit' : 'Add'} Threat</DialogTitle>
              <DialogDescription className="sr-only">
                {editingId ? 'Form to edit a threat.' : 'Form to add a new threat.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="threat-name">Name</Label>
                <Input
                  id="threat-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="threat-desc">Description</Label>
                <Textarea
                  id="threat-desc"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {editingId ? 'Update' : 'Create'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {threats.map((threat: any) => (
          <div key={threat.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">{threat.name}</h4>
                <p className="text-sm text-gray-600 mt-1">{threat.description}</p>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <button onClick={() => handleEdit(threat.id)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(threat.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Controls Section Component
const ControlsSection: React.FC<any> = ({ controls, addControl, updateControl, deleteControl, addAuditLog, userName }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'Preventive' as 'Preventive' | 'Detective',
    cost: '',
    effectiveness: '2' as '1' | '2' | '3',
    status: 'Active' as 'Active' | 'Pending' | 'Inactive',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name: formData.name,
      type: formData.type,
      cost: Number(formData.cost),
      effectiveness: Number(formData.effectiveness) as 1 | 2 | 3,
      status: formData.status,
    };

    if (editingId) {
      updateControl(editingId, data);
      addAuditLog(userName, `Updated control: ${formData.name}`);
    } else {
      addControl(data);
      addAuditLog(userName, `Added control: ${formData.name}`);
    }
    setFormData({ name: '', type: 'Preventive', cost: '', effectiveness: '2', status: 'Active' });
    setEditingId(null);
    setDialogOpen(false);
  };

  const handleEdit = (id: number) => {
    const item = controls.find((c: any) => c.id === id);
    if (item) {
      setFormData({
        name: item.name,
        type: item.type,
        cost: item.cost.toString(),
        effectiveness: item.effectiveness.toString() as '1' | '2' | '3',
        status: item.status,
      });
      setEditingId(id);
      setDialogOpen(true);
    }
  };

  const handleDelete = (id: number) => {
    const item = controls.find((c: any) => c.id === id);
    if (item && confirm(`Delete "${item.name}"?`)) {
      deleteControl(id);
      addAuditLog(userName, `Deleted control: ${item.name}`);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Controls Library</h3>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                setFormData({ name: '', type: 'Preventive', cost: '', effectiveness: '2', status: 'Active' });
                setEditingId(null);
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Control
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit' : 'Add'} Control</DialogTitle>
              <DialogDescription className="sr-only">
                {editingId ? 'Form to edit a control.' : 'Form to add a new control.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="control-name">Name</Label>
                <Input
                  id="control-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="control-type">Type</Label>
                <Select value={formData.type} onValueChange={(value: any) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Preventive">Preventive</SelectItem>
                    <SelectItem value="Detective">Detective</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="control-cost">Cost (IDR)</Label>
                <Input
                  id="control-cost"
                  type="number"
                  min="0"
                  value={formData.cost}
                  onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="control-effectiveness">Effectiveness (1-3)</Label>
                <Select
                  value={formData.effectiveness}
                  onValueChange={(value: any) => setFormData({ ...formData, effectiveness: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 - Low</SelectItem>
                    <SelectItem value="2">2 - Medium</SelectItem>
                    <SelectItem value="3">3 - High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="control-status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: any) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {editingId ? 'Update' : 'Create'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Name</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Type</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Cost</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Effectiveness</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {controls.map((control: any) => (
              <tr key={control.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm font-semibold text-gray-900">{control.name}</td>
                <td className="px-4 py-3 text-sm">
                  <span
                    className={`px-2 py-1 rounded-full text-xs ${
                      control.type === 'Preventive' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                    }`}
                  >
                    {control.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">{formatCurrency(control.cost)}</td>
                <td className="px-4 py-3 text-sm text-gray-900">{control.effectiveness}/3</td>
                <td className="px-4 py-3 text-sm">
                  <span
                    className={`px-2 py-1 rounded-full text-xs ${
                      control.status === 'Active'
                        ? 'bg-green-100 text-green-700'
                        : control.status === 'Pending'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {control.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleEdit(control.id)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(control.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
